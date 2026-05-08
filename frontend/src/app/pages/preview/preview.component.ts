import { Component, OnInit, OnDestroy, ElementRef, ViewChild, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PdfService, PreviewInfo, PreviewPage } from '../../services/pdf.service';

@Component({
  selector: 'app-preview',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="preview-container">
      <!-- Toolbar -->
      <div class="toolbar">
        <div class="toolbar-left">
          <button class="btn-back" routerLink="/">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            返回
          </button>
          <div class="page-info">
            <span class="current-page">{{currentPage}}</span>
            <span class="separator">/</span>
            <span class="total-pages">{{totalPages}}</span>
          </div>
        </div>

        <div class="toolbar-center">
          <div class="zoom-controls">
            <button class="btn-zoom" (click)="zoomOut()" [disabled]="zoomLevel <= 25">
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="2"/>
                <path d="M21 21L16.65 16.65" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="M8 11H14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
            <div class="zoom-value">
              <input 
                type="number" 
                [(ngModel)]="zoomLevel" 
                (change)="onZoomChange()"
                min="25" 
                max="400"
                class="zoom-input">
              <span class="zoom-percent">%</span>
            </div>
            <button class="btn-zoom" (click)="zoomIn()" [disabled]="zoomLevel >= 400">
              <svg viewBox="0 0 24 24" fill="none">
                <circle cx="11" cy="11" r="8" stroke="currentColor" stroke-width="2"/>
                <path d="M21 21L16.65 16.65" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <path d="M11 8V14M8 11H14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
            <button class="btn-zoom" (click)="fitToWidth()">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M21 3H3V21H21V3Z" stroke="currentColor" stroke-width="2"/>
                <path d="M9 12H15M9 12L11 10M9 12L11 14M15 12L13 10M15 12L13 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="toolbar-right">
          <button class="btn-download" (click)="download()">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M7 10L12 15L17 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M12 15V3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            下载 PDF
          </button>
        </div>
      </div>

      <div class="preview-body">
        <!-- Thumbnails Sidebar -->
        <div class="sidebar" [class.collapsed]="sidebarCollapsed">
          <div class="sidebar-header">
            <span class="sidebar-title">页面缩略图</span>
            <button class="btn-toggle-sidebar" (click)="toggleSidebar()">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
          <div class="thumbnails-container" #thumbnailsContainer>
            <div 
              *ngFor="let page of pages" 
              class="thumbnail"
              [class.active]="page.page_number === currentPage"
              (click)="goToPage(page.page_number)">
              <div class="thumbnail-wrapper">
                <img 
                  [src]="page.image_url"
                  [alt]="'Page ' + page.page_number"
                  loading="lazy">
              </div>
              <span class="thumbnail-number">{{page.page_number}}</span>
            </div>
          </div>
        </div>

        <!-- Main Preview -->
        <div 
          class="main-preview" 
          #mainPreview
          (wheel)="onWheel($event)"
          (scroll)="onScroll()">
          <div class="pages-container" [style.transform]="'scale(' + zoomLevel / 100 + ')'">
            <div 
              *ngFor="let page of pages" 
              class="page-wrapper"
              [id]="'page-' + page.page_number"
              [attr.data-page]="page.page_number">
              <img 
                [src]="page.image_url"
                [alt]="'Page ' + page.page_number"
                class="page-image"
                (load)="onPageLoad(page.page_number)">
              <div class="page-number-badge">{{page.page_number}}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Page Navigation -->
      <div class="page-nav">
        <button 
          class="btn-nav" 
          (click)="previousPage()" 
          [disabled]="currentPage <= 1">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
        <div class="page-jump">
          <input 
            type="number" 
            [(ngModel)]="jumpPage"
            (keyup.enter)="goToPage(jumpPage)"
            min="1"
            [max]="totalPages"
            class="jump-input">
          <button class="btn-jump" (click)="goToPage(jumpPage)">跳转</button>
        </div>
        <button 
          class="btn-nav" 
          (click)="nextPage()" 
          [disabled]="currentPage >= totalPages">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M9 18L15 12L9 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          </svg>
        </button>
      </div>

      <!-- Loading -->
      <div class="loading-overlay" *ngIf="isLoading">
        <div class="loading-content">
          <div class="loading-spinner"></div>
          <p>加载预览中...</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .preview-container {
      display: flex;
      flex-direction: column;
      height: calc(100vh - 80px);
      background: linear-gradient(135deg, #0a0a1a 0%, #1a1a3e 50%, #0d0d2b 100%);
    }

    /* Toolbar */
    .toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 24px;
      background: rgba(10, 10, 30, 0.8);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid rgba(0, 242, 254, 0.15);
    }

    .toolbar-left, .toolbar-right {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .btn-back {
      display: flex;
      align-items: center;
      gap: 8px;
      background: transparent;
      border: 1px solid rgba(255, 255, 255, 0.2);
      color: rgba(255, 255, 255, 0.8);
      padding: 8px 16px;
      border-radius: 8px;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .btn-back:hover {
      background: rgba(255, 255, 255, 0.05);
      border-color: rgba(0, 242, 254, 0.5);
      color: #00f2fe;
    }

    .btn-back svg {
      width: 18px;
      height: 18px;
    }

    .page-info {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 1rem;
      color: rgba(255, 255, 255, 0.8);
    }

    .current-page {
      font-weight: 600;
      color: #00f2fe;
    }

    .separator {
      color: rgba(255, 255, 255, 0.3);
    }

    .toolbar-center {
      display: flex;
      align-items: center;
    }

    .zoom-controls {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(255, 255, 255, 0.05);
      border-radius: 10px;
      padding: 4px;
    }

    .btn-zoom {
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: none;
      color: rgba(255, 255, 255, 0.7);
      cursor: pointer;
      border-radius: 8px;
      transition: all 0.3s ease;
    }

    .btn-zoom:hover:not(:disabled) {
      background: rgba(0, 242, 254, 0.15);
      color: #00f2fe;
    }

    .btn-zoom:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .btn-zoom svg {
      width: 20px;
      height: 20px;
    }

    .zoom-value {
      display: flex;
      align-items: center;
      gap: 2px;
    }

    .zoom-input {
      width: 50px;
      background: rgba(255, 255, 255, 0.1);
      border: none;
      border-radius: 6px;
      padding: 6px 8px;
      color: #fff;
      text-align: center;
      font-size: 0.9rem;
    }

    .zoom-input:focus {
      outline: none;
      background: rgba(0, 242, 254, 0.15);
    }

    .zoom-input::-webkit-inner-spin-button,
    .zoom-input::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }

    .zoom-percent {
      color: rgba(255, 255, 255, 0.5);
      font-size: 0.9rem;
    }

    .btn-download {
      display: flex;
      align-items: center;
      gap: 8px;
      background: linear-gradient(135deg, #00f2fe, #4facfe);
      border: none;
      color: #0a0a1a;
      padding: 10px 20px;
      border-radius: 10px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .btn-download:hover {
      transform: translateY(-1px);
      box-shadow: 0 8px 30px rgba(0, 242, 254, 0.3);
    }

    .btn-download svg {
      width: 18px;
      height: 18px;
    }

    /* Preview Body */
    .preview-body {
      display: flex;
      flex: 1;
      height: 100%;
      overflow: hidden;
      position: relative;
    }

    /* Sidebar */
    .sidebar {
      width: 200px;
      background: rgba(10, 10, 30, 0.6);
      border-right: 1px solid rgba(255, 255, 255, 0.1);
      display: flex;
      flex-direction: column;
      transition: all 0.3s ease;
    }

    .sidebar.collapsed {
      width: 0;
      padding: 0;
      overflow: hidden;
    }

    .sidebar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }

    .sidebar-title {
      font-size: 0.9rem;
      color: rgba(255, 255, 255, 0.7);
      font-weight: 500;
    }

    .btn-toggle-sidebar {
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: transparent;
      border: none;
      color: rgba(255, 255, 255, 0.5);
      cursor: pointer;
      border-radius: 6px;
      transition: all 0.3s ease;
    }

    .btn-toggle-sidebar:hover {
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
    }

    .btn-toggle-sidebar svg {
      width: 16px;
      height: 16px;
      transition: transform 0.3s ease;
    }

    .sidebar.collapsed .btn-toggle-sidebar svg {
      transform: rotate(180deg);
    }

    .thumbnails-container {
      flex: 1;
      overflow-y: auto;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .thumbnail {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .thumbnail-wrapper {
      width: 100%;
      background: rgba(255, 255, 255, 0.05);
      border: 2px solid transparent;
      border-radius: 8px;
      overflow: hidden;
      transition: all 0.3s ease;
    }

    .thumbnail:hover .thumbnail-wrapper {
      border-color: rgba(0, 242, 254, 0.3);
    }

    .thumbnail.active .thumbnail-wrapper {
      border-color: #00f2fe;
      box-shadow: 0 4px 20px rgba(0, 242, 254, 0.3);
    }

    .thumbnail-wrapper img {
      width: 100%;
      height: auto;
      display: block;
    }

    .thumbnail-number {
      font-size: 0.85rem;
      color: rgba(255, 255, 255, 0.5);
    }

    .thumbnail.active .thumbnail-number {
      color: #00f2fe;
      font-weight: 600;
    }

    /* Main Preview */
    .main-preview {
      flex: 1;
      overflow: auto;
      display: flex;
      justify-content: center;
      padding: 40px;
      background: rgba(0, 0, 0, 0.2);
    }

    .pages-container {
      display: flex;
      flex-direction: column;
      gap: 24px;
      transform-origin: top center;
      transition: transform 0.2s ease;
      width: fit-content;
      /* align-items: center; - Removed to allow natural width */
    }

    .page-wrapper {
      position: relative;
      background: #fff;
      border-radius: 8px;
      overflow: visible;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.5);
      margin: 0 auto;
    }

    .page-image {
      display: block;
      width: auto;
      max-width: none;
      height: auto;
    }

    .page-number-badge {
      position: absolute;
      bottom: 12px;
      right: 12px;
      background: rgba(0, 0, 0, 0.7);
      color: #fff;
      padding: 4px 12px;
      border-radius: 20px;
      font-size: 0.85rem;
      font-weight: 500;
    }

    /* Page Navigation */
    .page-nav {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      padding: 16px;
      background: rgba(10, 10, 30, 0.8);
      backdrop-filter: blur(10px);
      border-top: 1px solid rgba(255, 255, 255, 0.1);
    }

    .btn-nav {
      width: 44px;
      height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 10px;
      color: rgba(255, 255, 255, 0.8);
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .btn-nav:hover:not(:disabled) {
      background: rgba(0, 242, 254, 0.1);
      border-color: rgba(0, 242, 254, 0.5);
      color: #00f2fe;
    }

    .btn-nav:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }

    .btn-nav svg {
      width: 20px;
      height: 20px;
    }

    .page-jump {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .jump-input {
      width: 60px;
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 8px;
      padding: 10px 12px;
      color: #fff;
      text-align: center;
      font-size: 0.95rem;
    }

    .jump-input:focus {
      outline: none;
      border-color: rgba(0, 242, 254, 0.5);
    }

    .jump-input::-webkit-inner-spin-button,
    .jump-input::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }

    .btn-jump {
      background: rgba(0, 242, 254, 0.1);
      border: 1px solid rgba(0, 242, 254, 0.3);
      color: #00f2fe;
      padding: 10px 20px;
      border-radius: 8px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s ease;
    }

    .btn-jump:hover {
      background: rgba(0, 242, 254, 0.2);
      border-color: #00f2fe;
    }

    /* Loading */
    .loading-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(10, 10, 30, 0.95);
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }

    .loading-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      color: #fff;
    }

    .loading-spinner {
      width: 60px;
      height: 60px;
      border: 3px solid rgba(0, 242, 254, 0.2);
      border-top-color: #00f2fe;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* Scrollbar */
    .main-preview::-webkit-scrollbar,
    .thumbnails-container::-webkit-scrollbar {
      width: 8px;
    }

    .main-preview::-webkit-scrollbar-track,
    .thumbnails-container::-webkit-scrollbar-track {
      background: rgba(255, 255, 255, 0.05);
    }

    .main-preview::-webkit-scrollbar-thumb,
    .thumbnails-container::-webkit-scrollbar-thumb {
      background: rgba(0, 242, 254, 0.3);
      border-radius: 4px;
    }

    .main-preview::-webkit-scrollbar-thumb:hover,
    .thumbnails-container::-webkit-scrollbar-thumb:hover {
      background: rgba(0, 242, 254, 0.5);
    }

    /* Responsive */
    @media (max-width: 768px) {
      .sidebar {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        z-index: 100;
        background: rgba(10, 10, 30, 0.98);
      }

      .sidebar.collapsed {
        left: -200px;
      }

      .toolbar {
        flex-wrap: wrap;
        gap: 12px;
      }

      .toolbar-center {
        order: 3;
        width: 100%;
        justify-content: center;
      }
    }
  `]
})
export class PreviewComponent implements OnInit, OnDestroy {
  @ViewChild('mainPreview') mainPreview!: ElementRef;
  @ViewChild('thumbnailsContainer') thumbnailsContainer!: ElementRef;

  mergedId: string = '';
  pages: PreviewPage[] = [];
  totalPages = 0;
  currentPage = 1;
  jumpPage = 1;
  zoomLevel = 100;
  sidebarCollapsed = false;
  isLoading = true;
  loadedPages = new Set<number>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private pdfService: PdfService
  ) { }

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.mergedId = params['id'];
      this.loadPreview();
    });
  }

  ngOnDestroy() { }

  loadPreview() {
    this.isLoading = true;
    this.pdfService.getPreviewInfo(this.mergedId).subscribe({
      next: (info) => {
        this.pages = info.pages.map(p => ({
          ...p,
          image_url: this.pdfService.getPreviewPageUrl(this.mergedId, p.page_number)
        }));
        this.totalPages = info.total_pages;
        this.isLoading = false;
        setTimeout(() => this.fitToWidth(), 100);
      },
      error: (err) => {
        console.error('Load preview failed:', err);
        this.isLoading = false;
        this.router.navigate(['/']);
      }
    });
  }

  onPageLoad(pageNum: number) {
    this.loadedPages.add(pageNum);
  }

  goToPage(pageNum: number) {
    if (pageNum < 1 || pageNum > this.totalPages) return;

    this.currentPage = pageNum;
    this.jumpPage = pageNum;

    const pageElement = document.getElementById(`page-${pageNum}`);
    if (pageElement && this.mainPreview) {
      pageElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Scroll thumbnail into view
    this.scrollThumbnailIntoView(pageNum);
  }

  scrollThumbnailIntoView(pageNum: number) {
    if (this.thumbnailsContainer) {
      const container = this.thumbnailsContainer.nativeElement;
      const thumbnail = container.querySelector(`.thumbnail:nth-child(${pageNum})`);
      if (thumbnail) {
        thumbnail.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }

  previousPage() {
    if (this.currentPage > 1) {
      this.goToPage(this.currentPage - 1);
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.goToPage(this.currentPage + 1);
    }
  }

  onScroll() {
    if (!this.mainPreview) return;

    const container = this.mainPreview.nativeElement;
    const pages = container.querySelectorAll('.page-wrapper');

    let visiblePage = 1;
    const containerRect = container.getBoundingClientRect();
    const containerCenter = containerRect.top + containerRect.height / 2;

    pages.forEach((page: any) => {
      const rect = page.getBoundingClientRect();
      if (rect.top <= containerCenter && rect.bottom >= containerCenter) {
        visiblePage = parseInt(page.getAttribute('data-page') || '1');
      }
    });

    if (this.currentPage !== visiblePage) {
      this.currentPage = visiblePage;
      this.jumpPage = visiblePage;
    }
  }

  onWheel(event: WheelEvent) {
    // Ctrl + wheel for zoom
    if (event.ctrlKey) {
      event.preventDefault();
      if (event.deltaY < 0) {
        this.zoomIn();
      } else {
        this.zoomOut();
      }
    }
  }

  zoomIn() {
    if (this.zoomLevel < 400) {
      this.zoomLevel = Math.min(400, this.zoomLevel + 25);
    }
  }

  zoomOut() {
    if (this.zoomLevel > 25) {
      this.zoomLevel = Math.max(25, this.zoomLevel - 25);
    }
  }

  onZoomChange() {
    this.zoomLevel = Math.max(25, Math.min(400, this.zoomLevel));
  }

  fitToWidth() {
    if (!this.mainPreview) return;

    const container = this.mainPreview.nativeElement;
    const containerWidth = container.clientWidth - 48; // padding
    const firstPage = container.querySelector('.page-wrapper img');

    if (firstPage) {
      const imageWidth = firstPage.naturalWidth || 800;
      this.zoomLevel = Math.floor((containerWidth / imageWidth) * 100);
      this.zoomLevel = Math.max(25, Math.min(400, this.zoomLevel));
    }
  }

  toggleSidebar() {
    this.sidebarCollapsed = !this.sidebarCollapsed;
  }

  download() {
    const url = this.pdfService.getDownloadUrl(this.mergedId);
    window.open(url, '_blank');
  }
}
