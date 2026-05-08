import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-header',
    standalone: true,
    imports: [CommonModule, RouterLink],
    template: `
    <header class="header">
      <div class="header-content">
        <a routerLink="/" class="logo">
          <div class="logo-icon">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="url(#gradient1)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M14 2V8H20" stroke="url(#gradient2)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M12 18V12" stroke="url(#gradient3)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M9 15L12 12L15 15" stroke="url(#gradient3)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <defs>
                <linearGradient id="gradient1" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#00f2fe"/>
                  <stop offset="1" stop-color="#4facfe"/>
                </linearGradient>
                <linearGradient id="gradient2" x1="14" y1="2" x2="20" y2="8" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#00f2fe"/>
                  <stop offset="1" stop-color="#4facfe"/>
                </linearGradient>
                <linearGradient id="gradient3" x1="9" y1="12" x2="15" y2="18" gradientUnits="userSpaceOnUse">
                  <stop stop-color="#f093fb"/>
                  <stop offset="1" stop-color="#f5576c"/>
                </linearGradient>
              </defs>
            </svg>
          </div>
          <span class="logo-text">PDF Merger Pro</span>
        </a>
        <nav class="nav">
          <a routerLink="/" class="nav-link">
            <span class="nav-icon">🏠</span>
            首页
          </a>
        </nav>
      </div>
      <div class="header-glow"></div>
    </header>
  `,
    styles: [`
    .header {
      position: relative;
      background: rgba(10, 10, 30, 0.8);
      backdrop-filter: blur(20px);
      border-bottom: 1px solid rgba(0, 242, 254, 0.2);
      padding: 16px 32px;
      z-index: 100;
    }

    .header-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      max-width: 1400px;
      margin: 0 auto;
    }

    .header-glow {
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 1px;
      background: linear-gradient(90deg, transparent, #00f2fe, #4facfe, #00f2fe, transparent);
      animation: glow-pulse 3s ease-in-out infinite;
    }

    @keyframes glow-pulse {
      0%, 100% { opacity: 0.5; }
      50% { opacity: 1; }
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
      cursor: pointer;
    }

    .logo-icon {
      width: 40px;
      height: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .logo-icon svg {
      width: 100%;
      height: 100%;
    }

    .logo-text {
      font-size: 1.5rem;
      font-weight: 700;
      background: linear-gradient(135deg, #00f2fe 0%, #4facfe 50%, #f093fb 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      letter-spacing: 1px;
    }

    .nav {
      display: flex;
      gap: 24px;
    }

    .nav-link {
      display: flex;
      align-items: center;
      gap: 8px;
      color: rgba(255, 255, 255, 0.7);
      text-decoration: none;
      font-size: 0.95rem;
      padding: 8px 16px;
      border-radius: 8px;
      transition: all 0.3s ease;
    }

    .nav-link:hover {
      color: #fff;
      background: rgba(0, 242, 254, 0.1);
    }

    .nav-icon {
      font-size: 1.1rem;
    }
  `]
})
export class HeaderComponent { }
