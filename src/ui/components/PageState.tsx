import type { ReactNode } from 'react';

/** Holds a page's height while its index loads, so the footer never jumps. */
export function PageLoading({ label }: { label: string }) {
  return (
    <div className="page-state page-loading">
      <p role="status">{label}</p>
      <div className="skeleton" style={{ height: 'min(26rem, 52vw)' }} aria-hidden="true" />
      <div className="skeleton" style={{ height: '1.4rem', maxWidth: '26rem' }} aria-hidden="true" />
      <div className="skeleton" style={{ height: '1.4rem', maxWidth: '38rem' }} aria-hidden="true" />
    </div>
  );
}

export function PageError({ message, onRetry, children }: { message: string; onRetry: () => void; children?: ReactNode }) {
  return (
    <div className="page-state">
      <p role="alert">{message}</p>
      <p>Kiểm tra kết nối mạng rồi thử lại. Những bài đã lưu ngoại tuyến vẫn mở được từ Thư viện.</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>Thử lại</button>
      {children}
    </div>
  );
}

/** A 1.x article that did not open: either it can be tried again, or the address is wrong. */
export function ArticleMissing({ message, notFound, onRetry, children }: { message: string | null; notFound: string; onRetry: () => void; children: ReactNode }) {
  return (
    <div className="page-state">
      <h1 className="page-title" role={message ? 'alert' : undefined}>{message ? 'Chưa mở được bài' : notFound}</h1>
      <p>{message ?? 'Có thể liên kết đã cũ hoặc thiếu ký tự.'}</p>
      <div className="chip-row">
        {message && <button type="button" className="btn" onClick={onRetry}>Thử lại</button>}
        {children}
      </div>
    </div>
  );
}

/** A page whose index has not arrived: it keeps its name, and never claims to be empty. */
export function PagePending({ title, failed, onRetry }: { title: string; failed: boolean; onRetry: () => void }) {
  return (
    <>
      <header className="page-header"><h1 className="page-title">{title}</h1></header>
      {failed
        ? <PageError message="Chưa tải được danh sách này." onRetry={onRetry} />
        : <PageLoading label="Đang mở danh sách…" />}
    </>
  );
}
