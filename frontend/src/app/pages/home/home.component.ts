import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { PdfService, PDFInfo, MergeResult } from '../../services/pdf.service';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [CommonModule, FormsModule, DragDropModule],
    template: `
    <div class="home-container">
      <!-- Hero Section -->
      <section class="hero">
        <div class="hero-particles"></div>
        <h1 class="hero-title">
          <span class="gradient-text">PDF 智能合并工具</span>
        </h1>
        <p class="hero-subtitle">拖拽上传、一键合并、实时预览</p>
      </section>

      <!-- Upload Zone -->
      <section class="upload-section">
        <div 
          class="upload-zone"
          [class.drag-over]="isDragOver"
          (dragover)="onDragOver($event)"
          (dragleave)="onDragLeave($event)"
          (drop)="onDrop($event)"
          (click)="fileInput.click()">
          <input 
            #fileInput 
            type="file" 
            accept=".pdf" 
            multiple 
            hidden 
            (change)="onFileSelect($event)">
          <div class="upload-icon">
            <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="32" cy="32" r="30" stroke="url(#uploadGradient)" stroke-width="2" stroke-dasharray="8 4"/>
              <path d="M32 44V20M24 28L32 20L40 28" stroke="url(#uploadGradient)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
              <defs>
                <linearGradient id="uploadGradient" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#00f2fe"/>
                  <stop offset="1" stop-color="#4facfe"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <p class="upload-text">拖拽 PDF 文件到这里，或点击上传</p>
          <p class="upload-hint">支持多文件同时上传</p>
        </div>
      </section>

      <!-- Loading Overlay -->
      <div class="loading-overlay" *ngIf="isUploading">
        <div class="loading-spinner"></div>
        <p>正在上传...</p>
      </div>

      <!-- Files List -->
      <section class="files-section" *ngIf="uploadedFiles.length > 0">
        <div class="section-header">
          <h2 class="section-title">
            <span class="icon">📄</span>
            已上传文件 ({{uploadedFiles.length}})
          </h2>
          <div class="section-actions">
            <button class="btn-clear" (click)="clearAll()">
              <span class="icon">🗑️</span>
              清空全部
            </button>
          </div>
        </div>

        <div 
          class="files-list" 
          cdkDropList 
          (cdkDropListDropped)="dropFile($event)">
          <div 
            *ngFor="let file of uploadedFiles; let i = index" 
            class="file-card"
            cdkDrag>
            <div class="file-drag-handle" cdkDragHandle>
              <span class="drag-icon">⋮⋮</span>
            </div>
            <div class="file-icon">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" fill="url(#fileGradient)" opacity="0.2"/>
                <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="url(#fileGradient)" stroke-width="1.5"/>
                <path d="M14 2V8H20" stroke="url(#fileGradient)" stroke-width="1.5"/>
                <text x="12" y="17" text-anchor="middle" fill="#f5576c" font-size="5" font-weight="bold">PDF</text>
                <defs>
                  <linearGradient id="fileGradient" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#f093fb"/>
                    <stop offset="1" stop-color="#f5576c"/>
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div class="file-info">
              <span class="file-name">{{file.filename}}</span>
              <span class="file-meta">
                <span class="pages">📑 {{file.pages}} 页</span>
                <span class="size">💾 {{formatSize(file.size)}}</span>
              </span>
            </div>
            <div class="file-order">{{i + 1}}</div>
            <button class="btn-delete" (click)="deleteFile(file.id, $event)">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Merge Controls -->
        <div class="merge-controls">
          <div class="output-name">
            <label>输出文件名：</label>
            <input 
              type="text" 
              [(ngModel)]="outputFilename" 
              placeholder="merged.pdf"
              class="input-filename">
          </div>
          <button 
            class="btn-merge"
            [disabled]="uploadedFiles.length < 2 || isMerging"
            (click)="mergePdfs()">
            <span *ngIf="!isMerging" class="btn-content">
              <span class="icon">🔗</span>
              合并 PDF 文件
            </span>
            <span *ngIf="isMerging" class="btn-content">
              <span class="spinner"></span>
              正在合并...
            </span>
          </button>
        </div>
      </section>

      <!-- Merged Results -->
      <section class="results-section" *ngIf="mergedResults.length > 0">
        <div class="section-header">
          <h2 class="section-title">
            <span class="icon">✅</span>
            合并结果
          </h2>
        </div>

        <div class="results-list">
          <div *ngFor="let result of mergedResults" class="result-card">
            <div class="result-icon">
              <svg viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="24" r="22" fill="url(#successGradient)" opacity="0.15"/>
                <path d="M16 24L22 30L32 18" stroke="url(#successGradient)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
                <defs>
                  <linearGradient id="successGradient" x1="8" y1="8" x2="40" y2="40">
                    <stop stop-color="#00f2fe"/>
                    <stop offset="1" stop-color="#4facfe"/>
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div class="result-info">
              <span class="result-name">{{result.filename}}</span>
              <span class="result-meta">
                <span>📑 {{result.total_pages}} 页</span>
                <span>💾 {{formatSize(result.size)}}</span>
                <span>📁 合并自 {{result.source_files.length}} 个文件</span>
              </span>
            </div>
            <div class="result-actions">
              <button class="btn-preview" (click)="previewMerged(result.id)">
                <span class="icon">👁️</span>
                预览
              </button>
              <button class="btn-download" (click)="downloadMerged(result.id)">
                <span class="icon">⬇️</span>
                下载
              </button>
              <button class="btn-delete-result" (click)="deleteMerged(result.id)">
                <span class="icon">🗑️</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Toast Notification -->
      <div class="toast" [class.show]="showToast" [class.error]="toastType === 'error'">
        {{toastMessage}}
      </div>
    </div>
  `,
    styles: [`
    .home-container {
      max-width: 1200px;
      margin: 0 auto;
      position: relative;
    }

    /* Hero Section */
    .hero {
      text-align: center;
      padding: 60px 20px;
      position: relative;
      overflow: hidden;
    }

    .hero-particles {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: 
        radial-gradient(circle at 20% 30%, rgba(0, 242, 254, 0.1) 0%, transparent 50%),
        radial-gradient(circle at 80% 70%, rgba(79, 172, 254, 0.1) 0%, transparent 50%),
        radial-gradient(circle at 50% 50%, rgba(240, 147, 251, 0.05) 0%, transparent 70%);
      pointer-events: none;
    }

    .hero-title {
      font-size: 3rem;
      font-weight: 800;
      margin-bottom: 16px;
      position: relative;
      z-index: 1;
    }

    .gradient-text {
      background: linear-gradient(135deg, #00f2fe 0%, #4facfe 40%, #f093fb 70%, #f5576c 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      text-shadow: 0 0 60px rgba(0, 242, 254, 0.3);
    }

    .hero-subtitle {
      font-size: 1.2rem;
      color: rgba(255, 255, 255, 0.6);
      position: relative;
      z-index: 1;
    }

    /* Upload Zone */
    .upload-section {
      padding: 0 20px;
      margin-bottom: 40px;
    }

    .upload-zone {
      background: rgba(255, 255, 255, 0.02);
      border: 2px dashed rgba(0, 242, 254, 0.3);
      border-radius: 24px;
      padding: 60px 40px;
      text-align: center;
      cursor: pointer;
      transition: all 0.4s ease;
      position: relative;
      overflow: hidden;
    }

    .upload-zone::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: linear-gradient(135deg, rgba(0, 242, 254, 0.05) 0%, rgba(79, 172, 254, 0.05) 100%);
      opacity: 0;
      transition: opacity 0.3s ease;
    }

    .upload-zone:hover, .upload-zone.drag-over {
      border-color: rgba(0, 242, 254, 0.6);
      transform: translateY(-2px);
      box-shadow: 0 20px 60px rgba(0, 242, 254, 0.15);
    }

    .upload-zone:hover::before, .upload-zone.drag-over::before {
      opacity: 1;
    }

    .upload-icon {
      width: 80px;
      height: 80px;
      margin: 0 auto 24px;
      position: relative;
      z-index: 1;
    }

    .upload-icon svg {
      width: 100%;
      height: 100%;
      animation: float 3s ease-in-out infinite;
    }

    @keyframes float {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-10px); }
    }

    .upload-text {
      font-size: 1.2rem;
      color: rgba(255, 255, 255, 0.8);
      margin-bottom: 8px;
      position: relative;
      z-index: 1;
    }

    .upload-hint {
      font-size: 0.9rem;
      color: rgba(255, 255, 255, 0.4);
      position: relative;
      z-index: 1;
    }

    /* Loading Overlay */
    .loading-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(10, 10, 30, 0.9);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      z-index: 1000;
      color: #fff;
    }

    .loading-spinner {
      width: 50px;
      height: 50px;
      border: 3px solid rgba(0, 242, 254, 0.2);
      border-top-color: #00f2fe;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 16px;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* Files Section */
    .files-section, .results-section {
      padding: 0 20px;
      margin-bottom: 40px;
    }

    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }

    .section-title {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 1.4rem;
      font-weight: 600;
      color: #fff;
    }

    .section-title .icon {
      font-size: 1.6rem;
    }

    .btn-clear {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(245, 87, 108, 0.1);
      border: 1px solid rgba(245, 87, 108, 0.3);
      color: #f5576c;
      padding: 10px 20px;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .btn-clear:hover {
      background: rgba(245, 87, 108, 0.2);
      border-color: #f5576c;
    }

    /* Files List */
    .files-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .file-card {
      display: flex;
      align-items: center;
      gap: 16px;
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 16px;
      padding: 16px 20px;
      transition: all 0.3s ease;
    }

    .file-card:hover {
      background: rgba(255, 255, 255, 0.05);
      border-color: rgba(0, 242, 254, 0.3);
    }

    .file-drag-handle {
      cursor: grab;
      color: rgba(255, 255, 255, 0.3);
      padding: 8px;
    }

    .file-drag-handle:active {
      cursor: grabbing;
    }

    .drag-icon {
      font-size: 1.2rem;
      letter-spacing: 2px;
    }

    .file-icon {
      width: 40px;
      height: 40px;
      flex-shrink: 0;
    }

    .file-icon svg {
      width: 100%;
      height: 100%;
    }

    .file-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .file-name {
      font-size: 1rem;
      color: #fff;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .file-meta {
      display: flex;
      gap: 16px;
      font-size: 0.85rem;
      color: rgba(255, 255, 255, 0.5);
    }

    .file-order {
      width: 32px;
      height: 32px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, rgba(0, 242, 254, 0.2), rgba(79, 172, 254, 0.2));
      border-radius: 8px;
      font-weight: 600;
      color: #00f2fe;
    }

    .btn-delete {
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: 1px solid rgba(245, 87, 108, 0.3);
      border-radius: 8px;
      color: rgba(245, 87, 108, 0.7);
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .btn-delete:hover {
      background: rgba(245, 87, 108, 0.1);
      color: #f5576c;
      border-color: #f5576c;
    }

    .btn-delete svg {
      width: 16px;
      height: 16px;
    }

    /* Merge Controls */
    .merge-controls {
      display: flex;
      align-items: center;
      gap: 24px;
      margin-top: 24px;
      padding: 24px;
      background: rgba(255, 255, 255, 0.02);
      border-radius: 16px;
      border: 1px solid rgba(255, 255, 255, 0.08);
    }

    .output-name {
      display: flex;
      align-items: center;
      gap: 12px;
      flex: 1;
    }

    .output-name label {
      color: rgba(255, 255, 255, 0.6);
      white-space: nowrap;
    }

    .input-filename {
      flex: 1;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 10px;
      padding: 12px 16px;
      color: #fff;
      font-size: 1rem;
      transition: all 0.3s ease;
    }

    .input-filename:focus {
      outline: none;
      border-color: rgba(0, 242, 254, 0.5);
      box-shadow: 0 0 20px rgba(0, 242, 254, 0.1);
    }

    .btn-merge {
      background: linear-gradient(135deg, #00f2fe 0%, #4facfe 100%);
      border: none;
      padding: 14px 32px;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.3s ease;
      position: relative;
      overflow: hidden;
    }

    .btn-merge::before {
      content: '';
      position: absolute;
      top: 0;
      left: -100%;
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
      transition: left 0.5s ease;
    }

    .btn-merge:hover:not(:disabled)::before {
      left: 100%;
    }

    .btn-merge:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 10px 40px rgba(0, 242, 254, 0.4);
    }

    .btn-merge:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .btn-content {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 1rem;
      font-weight: 600;
      color: #0a0a1a;
    }

    .spinner {
      width: 18px;
      height: 18px;
      border: 2px solid rgba(10, 10, 26, 0.3);
      border-top-color: #0a0a1a;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    /* Results Section */
    .results-list {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .result-card {
      display: flex;
      align-items: center;
      gap: 20px;
      background: linear-gradient(135deg, rgba(0, 242, 254, 0.05), rgba(79, 172, 254, 0.03));
      border: 1px solid rgba(0, 242, 254, 0.2);
      border-radius: 16px;
      padding: 20px 24px;
      transition: all 0.3s ease;
    }

    .result-card:hover {
      border-color: rgba(0, 242, 254, 0.4);
      box-shadow: 0 10px 40px rgba(0, 242, 254, 0.1);
    }

    .result-icon {
      width: 48px;
      height: 48px;
      flex-shrink: 0;
    }

    .result-icon svg {
      width: 100%;
      height: 100%;
    }

    .result-info {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .result-name {
      font-size: 1.1rem;
      font-weight: 600;
      color: #fff;
    }

    .result-meta {
      display: flex;
      gap: 20px;
      font-size: 0.9rem;
      color: rgba(255, 255, 255, 0.5);
    }

    .result-actions {
      display: flex;
      gap: 12px;
    }

    .btn-preview, .btn-download {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      border-radius: 10px;
      font-size: 0.95rem;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .btn-preview {
      background: rgba(240, 147, 251, 0.1);
      border: 1px solid rgba(240, 147, 251, 0.3);
      color: #f093fb;
    }

    .btn-preview:hover {
      background: rgba(240, 147, 251, 0.2);
      border-color: #f093fb;
    }

    .btn-download {
      background: rgba(0, 242, 254, 0.1);
      border: 1px solid rgba(0, 242, 254, 0.3);
      color: #00f2fe;
    }

    .btn-download:hover {
      background: rgba(0, 242, 254, 0.2);
      border-color: #00f2fe;
    }

    .btn-delete-result {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: 1px solid rgba(245, 87, 108, 0.3);
      border-radius: 10px;
      font-size: 1rem;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .btn-delete-result:hover {
      background: rgba(245, 87, 108, 0.1);
      border-color: #f5576c;
    }

    /* Toast */
    .toast {
      position: fixed;
      bottom: 40px;
      left: 50%;
      transform: translateX(-50%) translateY(100px);
      background: linear-gradient(135deg, rgba(0, 242, 254, 0.9), rgba(79, 172, 254, 0.9));
      color: #0a0a1a;
      padding: 16px 32px;
      border-radius: 12px;
      font-weight: 500;
      opacity: 0;
      transition: all 0.3s ease;
      z-index: 1000;
      box-shadow: 0 10px 40px rgba(0, 242, 254, 0.3);
    }

    .toast.show {
      opacity: 1;
      transform: translateX(-50%) translateY(0);
    }

    .toast.error {
      background: linear-gradient(135deg, rgba(245, 87, 108, 0.9), rgba(240, 147, 251, 0.9));
    }

    /* CDK Drag & Drop */
    .cdk-drag-preview {
      background: rgba(10, 10, 30, 0.95);
      border: 2px solid rgba(0, 242, 254, 0.5);
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 242, 254, 0.3);
    }

    .cdk-drag-placeholder {
      opacity: 0.3;
    }

    .cdk-drag-animating {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }

    .files-list.cdk-drop-list-dragging .file-card:not(.cdk-drag-placeholder) {
      transition: transform 250ms cubic-bezier(0, 0, 0.2, 1);
    }

    /* Responsive */
    @media (max-width: 768px) {
      .hero-title {
        font-size: 2rem;
      }

      .merge-controls {
        flex-direction: column;
        align-items: stretch;
      }

      .result-card {
        flex-direction: column;
        text-align: center;
      }

      .result-actions {
        flex-wrap: wrap;
        justify-content: center;
      }
    }
  `]
})
export class HomeComponent implements OnInit, OnDestroy {
    uploadedFiles: PDFInfo[] = [];
    mergedResults: MergeResult[] = [];
    isDragOver = false;
    isUploading = false;
    isMerging = false;
    outputFilename = 'merged.pdf';

    showToast = false;
    toastMessage = '';
    toastType: 'success' | 'error' = 'success';
    private toastTimeout: any;

    constructor(
        private pdfService: PdfService,
        private router: Router
    ) { }

    ngOnInit() {
        this.loadFiles();
        this.loadMergedResults();
    }

    ngOnDestroy() {
        if (this.toastTimeout) {
            clearTimeout(this.toastTimeout);
        }
    }

    loadFiles() {
        this.pdfService.getFiles().subscribe({
            next: (files) => this.uploadedFiles = files,
            error: (err) => this.showToastMessage('加载文件失败: ' + err.message, 'error')
        });
    }

    loadMergedResults() {
        this.pdfService.getMergedFiles().subscribe({
            next: (results) => this.mergedResults = results,
            error: (err) => console.error('Load merged failed:', err)
        });
    }

    onDragOver(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragOver = true;
    }

    onDragLeave(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragOver = false;
    }

    onDrop(event: DragEvent) {
        event.preventDefault();
        event.stopPropagation();
        this.isDragOver = false;

        const files = event.dataTransfer?.files;
        if (files) {
            this.uploadFiles(Array.from(files));
        }
    }

    onFileSelect(event: Event) {
        const input = event.target as HTMLInputElement;
        if (input.files) {
            this.uploadFiles(Array.from(input.files));
        }
        input.value = '';
    }

    async uploadFiles(files: File[]) {
        const pdfFiles = files.filter(f => f.name.toLowerCase().endsWith('.pdf'));
        if (pdfFiles.length === 0) {
            this.showToastMessage('请选择 PDF 文件', 'error');
            return;
        }

        this.isUploading = true;
        let successCount = 0;

        for (const file of pdfFiles) {
            try {
                const result = await this.pdfService.uploadPdf(file).toPromise();
                if (result) {
                    this.uploadedFiles.push(result);
                    successCount++;
                }
            } catch (err: any) {
                this.showToastMessage(`上传失败: ${file.name}`, 'error');
            }
        }

        this.isUploading = false;
        if (successCount > 0) {
            this.showToastMessage(`成功上传 ${successCount} 个文件`, 'success');
        }
    }

    deleteFile(fileId: string, event: Event) {
        event.stopPropagation();
        this.pdfService.deleteFile(fileId).subscribe({
            next: () => {
                this.uploadedFiles = this.uploadedFiles.filter(f => f.id !== fileId);
                this.showToastMessage('文件已删除', 'success');
            },
            error: (err) => this.showToastMessage('删除失败: ' + err.message, 'error')
        });
    }

    clearAll() {
        const deletePromises = this.uploadedFiles.map(f =>
            this.pdfService.deleteFile(f.id).toPromise()
        );

        Promise.all(deletePromises).then(() => {
            this.uploadedFiles = [];
            this.showToastMessage('已清空所有文件', 'success');
        }).catch(() => {
            this.loadFiles();
            this.showToastMessage('部分文件删除失败', 'error');
        });
    }

    dropFile(event: CdkDragDrop<PDFInfo[]>) {
        moveItemInArray(this.uploadedFiles, event.previousIndex, event.currentIndex);
    }

    mergePdfs() {
        if (this.uploadedFiles.length < 2) {
            this.showToastMessage('请至少选择 2 个文件进行合并', 'error');
            return;
        }

        this.isMerging = true;
        const fileIds = this.uploadedFiles.map(f => f.id);

        this.pdfService.mergePdfs(fileIds, this.outputFilename).subscribe({
            next: (result) => {
                this.mergedResults.unshift(result);
                this.isMerging = false;
                this.showToastMessage('PDF 合并成功！', 'success');
            },
            error: (err) => {
                this.isMerging = false;
                this.showToastMessage('合并失败: ' + err.message, 'error');
            }
        });
    }

    previewMerged(mergedId: string) {
        this.router.navigate(['/preview', mergedId]);
    }

    downloadMerged(mergedId: string) {
        const url = this.pdfService.getDownloadUrl(mergedId);
        window.open(url, '_blank');
    }

    deleteMerged(mergedId: string) {
        this.pdfService.deleteMerged(mergedId).subscribe({
            next: () => {
                this.mergedResults = this.mergedResults.filter(r => r.id !== mergedId);
                this.showToastMessage('已删除合并结果', 'success');
            },
            error: (err) => this.showToastMessage('删除失败: ' + err.message, 'error')
        });
    }

    formatSize(bytes: number): string {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }

    showToastMessage(message: string, type: 'success' | 'error') {
        this.toastMessage = message;
        this.toastType = type;
        this.showToast = true;

        if (this.toastTimeout) {
            clearTimeout(this.toastTimeout);
        }

        this.toastTimeout = setTimeout(() => {
            this.showToast = false;
        }, 3000);
    }
}
