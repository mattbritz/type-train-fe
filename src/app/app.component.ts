import { AfterViewInit, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { DataService } from './services/data.service';
import { PrimeNGConfig } from 'primeng/api';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.css'],
    providers: []
})
export class AppComponent implements OnInit, AfterViewInit {

    constructor(private data: DataService, private cdr: ChangeDetectorRef) { }

    ngOnInit() {
        this.data.getTextTags();
    }
    ngAfterViewInit() {
        this.cdr.detectChanges();
    }
}
