import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface PDFInfo {
    id: string;
    filename: string;
    pages: number;
    size: number;
    upload_time: string;
}

export interface MergeResult {
    id: string;
    filename: string;
    total_pages: number;
    size: number;
    source_files: string[];
    created_at: string;
}

export interface PreviewPage {
    page_number: number;
    image_url: string;
    width: number;
    height: number;
}

export interface PreviewInfo {
    merged_id: string;
    total_pages: number;
    pages: PreviewPage[];
}

@Injectable({
    providedIn: 'root'
})
export class PdfService {
    private apiUrl = environment.apiUrl;

    constructor(private http: HttpClient) { }

    private handleError(error: HttpErrorResponse) {
        let errorMessage = 'An unknown error occurred';
        if (error.error instanceof ErrorEvent) {
            errorMessage = error.error.message;
        } else {
            errorMessage = error.error?.detail || `Error Code: ${error.status}`;
        }
        console.error('API Error:', errorMessage);
        return throwError(() => new Error(errorMessage));
    }

    uploadPdf(file: File): Observable<PDFInfo> {
        const formData = new FormData();
        formData.append('file', file);
        return this.http.post<PDFInfo>(`${this.apiUrl}/upload`, formData)
            .pipe(catchError(this.handleError));
    }

    getFiles(): Observable<PDFInfo[]> {
        return this.http.get<PDFInfo[]>(`${this.apiUrl}/files`)
            .pipe(catchError(this.handleError));
    }

    deleteFile(fileId: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/files/${fileId}`)
            .pipe(catchError(this.handleError));
    }

    mergePdfs(fileIds: string[], outputFilename: string = 'merged.pdf'): Observable<MergeResult> {
        return this.http.post<MergeResult>(`${this.apiUrl}/merge`, {
            file_ids: fileIds,
            output_filename: outputFilename
        }).pipe(catchError(this.handleError));
    }

    getPreviewInfo(mergedId: string): Observable<PreviewInfo> {
        return this.http.get<PreviewInfo>(`${this.apiUrl}/preview/${mergedId}`)
            .pipe(catchError(this.handleError));
    }

    getPreviewPageUrl(mergedId: string, pageNum: number): string {
        return `${this.apiUrl}/preview/${mergedId}/page/${pageNum}`;
    }

    getDownloadUrl(mergedId: string): string {
        return `${this.apiUrl}/download/${mergedId}`;
    }

    getMergedFiles(): Observable<MergeResult[]> {
        return this.http.get<MergeResult[]>(`${this.apiUrl}/merged`)
            .pipe(catchError(this.handleError));
    }

    deleteMerged(mergedId: string): Observable<any> {
        return this.http.delete(`${this.apiUrl}/merged/${mergedId}`)
            .pipe(catchError(this.handleError));
    }
}
