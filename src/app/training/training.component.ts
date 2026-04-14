import { identifierModuleUrl } from '@angular/compiler';
import { Component, Input, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { SelectItem } from 'primeng/api';
import { fromEvent, Subscription, timer } from 'rxjs';
import { filter } from 'rxjs/operators'
import { TextTag, TypingText, Miss, TestState, ResultReply, TextItem } from '../model/models';
import { DataService } from '../services/data.service';


@Component({
  selector: 'training',
  templateUrl: './training.component.html',
  styleUrls: ['./training.component.scss']
})
export class TrainingComponent implements OnInit, OnDestroy {

  private static readonly MILLIS_IN_MIN = 60000;

  state: State = State.READY;
  State = State;

  // Variables to track the test state.
  testInProgress = false;
  private goalText: string;
  private goalWords: string[];
  remainingText;
  private cursorIndex: number = 0;
  private wordIndex: number = 0;
  private charIndex: number = 0;
  private badWords: Map<number, Set<number>> = new Map();
  tState: TestState;
  startTime: Date;

  // bools for enabling/disabling elements
  disableDropdown = false;
  disableEdit = false;
  noDelete = true;

  public textItems: TextItem[] = [];
  private textItemMap: Map<string, TextItem> = new Map();
  // The text tag that is selected by the dropdown.
  public selectedTag: TextTag;
  private typingText: TypingText;

  // Stores subs for destruction.
  private keydownSub: Subscription;
  private keypressSub: Subscription;
  private subs: Subscription[] = [];

  // References to HTML elements for programatically 
  // adding and removing children elements to display.
  private bdiElement: Element;
  private typedAreaElement: Element;
  private titleElement: Element;
  private editBodyElement: Element;

  // Fields to store css class names.
  private readonly successClass = 'success';
  private readonly failClass = 'fail';
  private readonly spaceFailClass = 'space-fail';

  constructor(public data: DataService) { }

  ngOnInit(): void {
    
    // This isn't ideal for getting the tags... maybe some kind of discovery?
    this.subs.push(
      this.data.tags.subscribe(tags => {
        this.textItems = tags.map(t => new TextItem(t))
        this.textItems.forEach(ti => this.textItemMap.set(ti.value.id, ti));
        this.textItems.push(new TextItem(DataService.loremText));
      })
    );
    // TODO - filter out ctrl-z, crtl-enter??
    this.keydownSub = fromEvent(document, 'keydown')
      .pipe(
        filter((keyvent: KeyboardEvent) => this.keyFilter(keyvent))
        )
      .subscribe((keyvent: KeyboardEvent) => this.handleKeyDown(keyvent.key));
    
    this.keypressSub = fromEvent(document, 'keypress')
      .pipe(
        filter((keyvent: KeyboardEvent) => this.keyFilter(keyvent))
        )
      .subscribe((keyvent: KeyboardEvent) => this.handleKeypress(keyvent.key));
  }

  ngAfterViewInit() {
    this.bdiElement = document.getElementById('bdi');
    this.typedAreaElement = document.getElementById('typed-area');
    this.titleElement = document.getElementById('title');
    this.editBodyElement = document.getElementById('edit-body');
    this.setGoalText(DataService.loremText);
  }

  ngOnDestroy(): void {
    this.keydownSub.unsubscribe();
    this.keypressSub.unsubscribe();
    this.subs.forEach(s => s.unsubscribe);
  }

  private keyFilter(keyvent: KeyboardEvent) {
    return this.state === State.TESTING 
      && keyvent.code !== 'Enter' 
      && keyvent.key !== 'Control'
      && !(keyvent.ctrlKey && keyvent.code === 'KeyZ');
  }

  private updateTextItems(tag: TextTag) {
    let ti = this.textItemMap.get(tag.id);

    if (!ti) {
      ti = new TextItem(tag);
      this.textItems.push(ti);
      this.textItemMap.set(tag.id, ti);
    } else {
      ti.label = tag.title;
      ti.value = tag;
    }
  }

  private removeTextItem(id: string) {
    const ti = this.textItemMap.get(id);

    if (ti) { 
      this.textItemMap.delete(id);
      const i = this.textItems.findIndex(t => t.value.id === id);
      this.textItems.splice(i, 1);
    }
  }

  private handleKeypress(key: string) {
    if (this.cursorIndex < this.goalText.length) {
            
      if (!this.startTime) {
        this.startTime = new Date();
      }
      
      this.tState.keypresses++;

      const bdiSpan = document.createElement('span');
      const taSpan = document.createElement('span');

      const goalKey = this.goalText[this.cursorIndex++];

      if (key === goalKey) {
        // The keypress was successful.
        bdiSpan.className = this.successClass;

        if (this.cursorIndex === this.goalText.length) {
          this.finishTest();
        }
      } else {
        // The keypress was a miss.
        console.debug(goalKey);
        this.tState.misses.push(new Miss(0, goalKey, key));
        bdiSpan.className = taSpan.className = this.failClass

        if (key === ' ') {
          bdiSpan.className = this.spaceFailClass;
        }

        if (goalKey !== ' ') {
          if (!this.badWords.get(this.wordIndex)) {
            this.badWords.set(this.wordIndex, new Set());
          }

          this.badWords.get(this.wordIndex).add(this.charIndex);
          console.debug(this.badWords);
        } else {
          this.tState.missedSpaces++;
        }
      }

      // If we are on the character 1 greater than the word length, shift to new word.
      if (++this.charIndex > this.goalWords[this.wordIndex].length) {
        this.wordIndex++;
        this.charIndex = 0;
        console.debug("new word index:", this.wordIndex, "-->", this.goalWords[this.wordIndex]);
      }

      // Take off the first char of remaining text.
      this.remainingText = this.remainingText.substr(1, this.remainingText.length - 1);

      // Add new span element to the document with the stylized text.
      bdiSpan.appendChild(document.createTextNode(key));
      taSpan.appendChild(document.createTextNode(key));
      this.bdiElement.appendChild(bdiSpan);
      this.typedAreaElement.appendChild(taSpan);
    }
  }

  private handleKeyDown(key: string) {
    if (key == 'Backspace' && this.cursorIndex > 0) {
      this.tState.backspaces++;

      if (this.bdiElement.lastChild) {
        this.bdiElement.removeChild(this.bdiElement.lastChild);
      }

      if (this.typedAreaElement.lastChild) {
        this.typedAreaElement.removeChild(this.typedAreaElement.lastChild);
      }

      this.remainingText = this.goalText[--this.cursorIndex].concat(this.remainingText);

      if (--this.charIndex < 0) {
        this.charIndex = this.goalWords[--this.wordIndex].length;
        console.debug("new word index:", this.wordIndex, "-->", this.goalWords[this.wordIndex]);
      }

      // check if this backspace fixed a bad word.
      const badChars = this.badWords.get(this.wordIndex);

      if (badChars) {
        console.log(this.badWords);
        badChars.delete(this.charIndex);

        if (badChars.size === 0) {
          this.badWords.delete(this.wordIndex);
        }

        console.debug(this.badWords);
      }
    }
  }

  onTextChange() {
    this.data.getText(this.selectedTag.id)
       .subscribe(tt => this.setGoalText(tt as TypingText));
  }

  private setGoalText(tt: TypingText) {
    this.bdiElement.innerHTML = '';
    this.typedAreaElement.innerHTML = '';
    this.goalText = this.remainingText = tt.body;
    this.goalWords = this.goalText.split(/\s+/);

    if (this.state === State.EDIT) {
      this.titleElement.innerHTML = tt.title;
      this.editBodyElement.innerHTML = this.goalText;
    }
  }

  // Start/Stop test

  startTest() {
    this.state = State.TESTING;
    this.remainingText = this.goalText;
    this.cursorIndex = this.wordIndex = this.charIndex = 0;
    this.badWords = new Map();
    this.tState = new TestState();
    this.editBodyElement.innerHTML = 
      this.typedAreaElement.innerHTML = 
      this.bdiElement.innerHTML = '';
  }

  finishTest() {
    this.state = State.FINISHED;
    this.tState.duration = new Date().getTime() - this.startTime.getTime();
    this.startTime = undefined;
    const mins = this.tState.duration / TrainingComponent.MILLIS_IN_MIN;
    this.tState.wpm = this.goalWords.length / mins;
    this.tState.cpm = this.goalText.length / mins;
  }

  cancelTest() {
    this.state = State.READY;
    this.tState = undefined;
    this.startTime = undefined;
  }

  // Edit 

  editModeClicked() {
    this.state = State.EDIT;
    this.titleElement.innerHTML = this.selectedTag.title;
    this.typedAreaElement.innerHTML = '';
    this.editBodyElement.innerHTML = this.goalText;
  }

  createClicked() {
    this.state = State.EDIT;
    this.selectedTag = undefined;
    this.titleElement.innerHTML = 'New Title';
    this.editBodyElement.innerHTML = 'New Body';
  }

  saveClicked() {
    this.typingText = this.makeTextFromElements();
    this.typingText.id = this.selectedTag.id;
    this.data.editText(this.typingText)
      .subscribe((reply: ResultReply) => {
        console.debug(reply);
        if (reply.successful) {
          //this.updateTagOptions(this.typingText);
          this.selectedTag.title = this.typingText.title;
          this.setGoalText(this.typingText);
        }
      });
  }

  deleteClicked() {
    if (this.selectedTag) {
      // TODO - Should have a confirmation dialog
      const id = this.selectedTag.id;
      this.noDelete = true;
      this.data.deleteText(id)
        .subscribe((reply) => {
          this.noDelete = false; 
          
          if (reply.successful) {
            this.selectedTag = undefined;
            this.titleElement.innerHTML = 'New Title';
            this.editBodyElement.innerHTML = 'New Body';
            this.removeTextItem(id);
          }
        });
    }
  }

  createNewClicked() {
    this.data.createText(this.makeTextFromElements())
      .subscribe(reply => {
        if (reply.successful) {
          this.updateTextItems(reply.result);
          this.selectedTag = reply.result;
          this.onTextChange();
        }
      });
  }

  makeTextFromElements() {
    let body = this.editBodyElement.textContent;
    body = body.replace(/\s+/g, ' ').trim();
    

    return new TypingText(
      body,
      this.titleElement.textContent
    );
  }

  disableText() {
    return this.state !== State.EDIT && this.state !== State.TESTING;
  }

  disableDelete() {
    return !this.selectedTag || this.selectedTag.id === DataService.LOREM_ID || !this.noDelete
  }
}

export enum State { 
  READY,
  TESTING, 
  FINISHED,
  EDIT
}
