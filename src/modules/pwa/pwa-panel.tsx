"use client";
import { useState } from "react";
import { Download, RefreshCw, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { usePwa } from "./use-pwa";
import type { useCheckoutPush } from "./use-checkout-push";

export function PwaPanel({ pwa, busy, checkoutPush, canConfigurePush, signedIn }: {
  pwa: ReturnType<typeof usePwa>;
  busy: boolean;
  checkoutPush: ReturnType<typeof useCheckoutPush>;
  canConfigurePush: boolean;
  signedIn: boolean;
}) {
  const [confirm, setConfirm] = useState(false);
  return (
    <section className="panel form-stack" aria-labelledby="pwa-title">
      <div className="section-heading">
        <h2 id="pwa-title">Cài ứng dụng</h2>
        <Smartphone size={19} aria-hidden="true" />
      </div>
      <p className="help" role="status">
        {pwa.standalone ? "Bạn đang mở Đủ giờ dưới dạng ứng dụng." : "Thêm Đủ giờ vào màn hình chính để mở như một ứng dụng."}
        {pwa.ready && " Giao diện đã sẵn sàng mở khi mất mạng."}
      </p>
      {pwa.canInstall && !pwa.standalone && (
        <Button variant="outline" onClick={pwa.install} disabled={busy}>
          <Download aria-hidden="true" /> Cài Đủ giờ
        </Button>
      )}
      {!pwa.standalone && (
        <p className="help">
          iPhone/iPad: mở bằng Safari, chọn Chia sẻ → Thêm vào Màn hình chính.
          Android hoặc máy tính: mở menu trình duyệt, chọn Cài ứng dụng hoặc Thêm vào màn hình chính nếu có.
        </p>
      )}
      <p className="notice">
        Dữ liệu luôn lưu trên thiết bị, có thể chấm công khi mất mạng.
        App tự đồng bộ Firebase khi có mạng và đã đăng nhập Google, kể cả sau khi mở lại app.
        Lần đầu hãy mở app có mạng và chờ giao diện sẵn sàng. Xuất JSON định kỳ để có bản sao lưu.
      </p>
      {checkoutPush.configured && (
        <div className="form-stack">
          <h3>Nhắc giờ rời công ty</h3>
          <p className="help">Nhận thông báo sau 8 tiếng nếu ca văn phòng còn mở. Lịch nhắc cập nhật khi sổ đồng bộ. Mỗi tài khoản dùng một thiết bị nhận nhắc.</p>
          {!signedIn ? <p className="help">Đăng nhập Google để bật nhắc giờ về.</p>
            : !checkoutPush.supported ? <p className="help">Trên iPhone/iPad, mở Đủ giờ từ Màn hình chính để bật thông báo.</p>
            : <>
              <Button variant="outline" disabled={!canConfigurePush || busy || checkoutPush.busy} onClick={checkoutPush.toggle}>
                {checkoutPush.busy ? "Đang cập nhật…" : checkoutPush.enabled ? "Tắt nhắc trên thiết bị này" : "Bật nhắc trên thiết bị này"}
              </Button>
              {!canConfigurePush && <p className="help">Kết nối mạng và đồng bộ sổ để đổi cài đặt nhắc giờ về.</p>}
            </>}
          {checkoutPush.error && <p className="form-error" role="alert">{checkoutPush.error}</p>}
          {checkoutPush.syncError && <p className="form-error" role="status">Lịch nhắc chưa cập nhật được. App sẽ thử lại khi có mạng.</p>}
        </div>
      )}
      {pwa.waiting && (
        <>
          <p className="help" role="status">Có phiên bản mới. Lưu các thay đổi trước khi cập nhật.</p>
          <Button variant="outline" disabled={busy || pwa.updating || !pwa.online} onClick={() => setConfirm(true)}>
            <RefreshCw aria-hidden="true" /> {pwa.updating ? "Đang cập nhật…" : "Cập nhật ứng dụng"}
          </Button>
        </>
      )}
      {pwa.error && <p className="form-error" role="alert">{pwa.error}</p>}
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cập nhật và mở lại ứng dụng?</AlertDialogTitle>
            <AlertDialogDescription>
              Cửa sổ này sẽ tải lại. Hãy lưu cài đặt đang sửa trước khi tiếp tục. Dữ liệu đã lưu và ca đang chạy được giữ nguyên; các cửa sổ khác không tự tải lại.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Để sau</AlertDialogCancel>
            <AlertDialogAction disabled={busy || !pwa.online} onClick={pwa.update}>Cập nhật và tải lại</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
