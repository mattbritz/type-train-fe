import { ListRange } from '@angular/cdk/collections';
import { HttpClient } from '@angular/common/http';
import { splitClasses } from '@angular/compiler';
import { EventEmitter, Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ResultReply, TextItem, TextTag, TypingText } from '../model/models';

@Injectable({
  providedIn: 'root'
})
export class DataService {

  public  static readonly LOREM = 'Lorem Ipsum';
  public static readonly LOREM_ID = 'L';
  private static readonly LOREM_BOD = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit' +
  'sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam,' +
  'quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.';

  public static loremText: TypingText;
  public textsCache: Map<string, TypingText> = new Map();

  readonly baseUrl = 'http://localhost:8080';
  readonly createPath = '/createText';
  readonly editPath = '/editText';
  readonly deletePath = '/deleteText?id='
  readonly getTextPath = '/getText?id=';
  readonly getTextTagsPath = '/getTextTags';

  public tags: EventEmitter<TextTag[]> = new EventEmitter();
  public tagUpdate: EventEmitter<TextTag> = new EventEmitter();
  public tagRemoved: EventEmitter<TextTag> = new EventEmitter();

  constructor(private http: HttpClient) {
    const loremJson = localStorage.getItem(DataService.LOREM);

    if (loremJson) {
      DataService.loremText = JSON.parse(loremJson);
    } else {
      DataService.loremText = new TypingText(DataService.LOREM_BOD, DataService.LOREM, DataService.LOREM_ID)
    }

    this.textsCache.set(DataService.LOREM_ID, DataService.loremText);
  }

  /**
   * Create typing text request
   * @param tt the tpying text to create.
   * @returns observable of the http put
   */
  public createText(tt: TypingText){
    return this.http.put(this.baseUrl + this.createPath, tt)
      .pipe(
        tap((reply: ResultReply) => {
        })
      );
  }

  /**
   * Edit typing text request
   * @param tt 
   * @returns observable of the http post
   */
  public editText(tt: TypingText) {
    if (tt.id === DataService.LOREM_ID) {
      DataService.loremText = tt;
      localStorage.setItem(DataService.LOREM, JSON.stringify(DataService.loremText));
    }

    return this.http.post(this.baseUrl + this.editPath, tt)
      .pipe(
        tap((reply: ResultReply) => {
          if (reply.successful) {
            this.updateTextData(tt);
          } else {
            console.log(reply);
          }
        })
      );
  }

  /**
   * Delete typing text request.
   * @param id the id of the typing text to delete.
   * @returns observable of the delete request
   */
  public deleteText(id: string) {
    return this.http.delete(this.baseUrl + this.deletePath + id)
      .pipe(
        tap((reply: ResultReply) => {
          if (reply.successful) {
            this.deleteFromCache(id);
          } else {
            console.debug(reply);
          }
        })
      );
  }

  /**
   * 
   */
  public getTextTags() {
    this.http.get(this.baseUrl + this.getTextTagsPath)
      .subscribe((tags: TextTag[]) => {
        if (!tags || tags.length === 0) {
          console.debug("Didn't get any text tags.");
        } else {
          //tags.forEach(t => this.textTags.set(t.id, t));
          this.tags.emit(tags);
        }
      });
  }

  /**
   * Gets a typing text.
   * @param id 
   * @returns An observable of the typing text to get
   */
  public getText(id: string) {
    if (this.textsCache.has(id)) {
      return of(this.textsCache.get(id));
    } else {
      return this.http.get(this.baseUrl + this.getTextPath + id)
        .pipe(
          tap(tt => this.addToCache(tt as TypingText))
        );
    }
  }

  private updateTextData(update: TypingText) {
    this.tagUpdate.emit(update);

    // May need to update cached data.
    const tt = this.textsCache.get(update.id);
    if (tt) {
      tt.title = update.title;
      tt.body = update.body;
    }
  }

  private static readonly CACHE_SIZE = 120;
  private accessQ: string[] = [];

  private addToCache(tt: TypingText) {
    if (this.accessQ.length >= DataService.CACHE_SIZE) {
      this.textsCache.delete(this.accessQ.shift());
    }
    
    this.accessQ.push(tt.id);
    this.textsCache.set(tt.id, tt);
  }

  private deleteFromCache(id) {
    if (this.textsCache.delete(id)) {
      let i = this.accessQ.findIndex(elm => elm === id);
      if (~i) {
        this.accessQ.splice(i, 1);
      }
    }
  }
}
