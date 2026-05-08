import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home/home.component';
import { PreviewComponent } from './pages/preview/preview.component';

export const routes: Routes = [
    { path: '', component: HomeComponent },
    { path: 'preview/:id', component: PreviewComponent },
    { path: '**', redirectTo: '' }
];
