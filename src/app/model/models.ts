import { SelectItem } from "primeng/api";

export class TextTag {
    id?: string;
    title: string;

    constructor(title: any, id: any) {
        this.title = title;
        this.id = id;
    }
}

export class TextItem implements SelectItem {
    label?: string;
    value: TextTag;
    styleClass?: string;
    icon?: string;
    title?: string;
    disabled?: boolean;

    constructor(tag: TextTag) {
        this.label = tag.title;
        this.value = tag;
    }
}

export class TypingText extends TextTag {
    body: string;

    constructor(body: string, title: string, id?:string) {
        super(title, id);
        this.body=body;
    }
}

export class TestState {
  
constructor(
    public duration = 0,
    public wpm = 0,
    public cpm = 0,
    public keypresses = 0,
    public backspaces = 0,
    public missedSpaces = 0,
    public misses: Miss[] = [],
    public finalInputText: string = ''
    ) {}
}

/**
 * Represents a miss.
 */
 export class Miss {

    constructor(
      wordIndex: number,
      goalChar: string,
      wrongChar: string
    ) {}
  }
  

export class ResultReply {
    successful?: boolean;
    result: any;
}