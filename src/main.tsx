import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';
import App from './App.tsx';
import { preloadPath } from './lib/data/detail';
import './index.css';

// basename khớp với Vite `base` (dev: "/", build GitHub Pages: "/thu-mua-duoc-lieu/").
const basename = import.meta.env.BASE_URL;

/**
 * Gỡ các thẻ SEO do prerender bake sẵn (đánh dấu `data-ssg` trong scripts/prerender.ts)
 * TRƯỚC khi React mount. React 19 chỉ dedupe thẻ metadata do chính nó render — thẻ tĩnh
 * có sẵn trong HTML thì nó bơm chồng lên, sinh 2 <title>/canonical/description/OG trong
 * DOM (lỗi "defined multiple times" mà công cụ SEO chạy JS bắt được). Bot không chạy JS
 * vẫn đọc được bản tĩnh; bot có chạy JS thì thấy đúng một bộ do <Seo> render lại ngay sau.
 *
 * Nội dung chi tiết (cây/hub/bài) nằm ở chunk riêng, tải lười. Chờ chunk của route hiện
 * tại về rồi mới mount: trong lúc chờ, HTML prerender vẫn nằm nguyên trên màn hình, nên
 * không có nhịp trang trắng / fallback nào giữa bản tĩnh và bản React.
 */
const routePath = location.pathname.slice(basename.length - 1) || '/';
preloadPath(routePath).then(() => {
  // Gỡ ngay trước khi mount (không gỡ sớm hơn): trong lúc chờ chunk, <head> tĩnh vẫn đủ thẻ.
  document.head.querySelectorAll('[data-ssg]').forEach((el) => el.remove());
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter basename={basename}>
        <App />
      </BrowserRouter>
    </StrictMode>,
  );
});
