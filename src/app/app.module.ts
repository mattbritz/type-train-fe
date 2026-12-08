import { NgModule, provideZoneChangeDetection } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { provideHttpClient } from '@angular/common/http';
import { providePrimeNG } from 'primeng/config';
import { SelectModule } from 'primeng/select';

import { AppComponent } from './app.component';
import { TrainingComponent } from './training/training.component';
import { TypeTrainTheme } from './theme';

@NgModule({
    declarations: [
        AppComponent,
        TrainingComponent,
    ],
    imports: [
        BrowserModule,
        FormsModule,
        SelectModule,
    ],
    providers: [
        provideZoneChangeDetection({ eventCoalescing: true }),
        provideHttpClient(),
        providePrimeNG({
            theme: {
                preset: TypeTrainTheme,
                options: {
                    // The app is always dark; `app-dark` is set on <html> in index.html.
                    darkModeSelector: '.app-dark',
                },
            },
        }),
    ],
    bootstrap: [AppComponent]
})
export class AppModule { }
