/**
 * leader-auto-auth.js - Module Xử Lý Đăng Ký Tự Động Qua Email Giáo Dục (.edu.vn) & OTP
 * (Đã thay thế window.prompt bằng HTML Modal chống tự đóng khi chuyển tab/app)
 */
const LeaderAutoAuth = (() => {
  
  // Kiểm tra định dạng email giáo dục
  function isEduEmail(email) {
    if (!email) return false;
    return String(email).trim().toLowerCase().endsWith(".edu.vn");
  }

  // Tạo và hiển thị Modal HTML nhập OTP (Không bị tự tắt khi chuyển tab hay sang app khác)
  function showOTPModal(email) {
    return new Promise((resolve) => {
      // Xóa modal cũ nếu đang tồn tại
      const existingModal = document.getElementById("custom-otp-modal");
      if (existingModal) existingModal.remove();

      // Dựng HTML Modal giao diện hiện đại
      const modalHtml = `
        <div id="custom-otp-modal" style="
          position: fixed; top: 0; left: 0; width: 100%; height: 100%;
          background: rgba(0, 0, 0, 0.6); display: flex; align-items: center;
          justify-content: center; z-index: 99999; font-family: sans-serif; padding: 16px; box-sizing: border-box;
        ">
          <div style="
            background: #ffffff; width: 100%; max-width: 400px; padding: 24px;
            border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.25); text-align: center;
          ">
            <h3 style="margin-top: 0; color: #1a73e8; font-size: 1.25rem;">🔑 Xác Nhận Mã OTP</h3>
            <p style="font-size: 0.9rem; color: #5f6368; margin-bottom: 16px; line-height: 1.4;">
              Mã OTP 6 chữ số đã được gửi tới email:<br><strong style="color: #202124;">${email}</strong>
            </p>
            <input type="text" id="custom-otp-input" maxlength="6" placeholder="000000" autocomplete="off" style="
              width: 100%; padding: 12px; font-size: 1.6rem; text-align: center; letter-spacing: 6px;
              border: 2px solid #aecbfa; border-radius: 8px; outline: none; margin-bottom: 20px;
              box-sizing: border-box; font-weight: bold; color: #1a73e8;
            " />
            <div style="display: flex; gap: 10px; justify-content: flex-end;">
              <button id="btn-cancel-otp" style="
                flex: 1; padding: 10px; background: #f1f3f4; border: none; border-radius: 6px;
                color: #3c4043; font-weight: 500; cursor: pointer; font-size: 0.95rem;
              ">Hủy</button>
              <button id="btn-submit-otp" style="
                flex: 1; padding: 10px; background: #1a73e8; border: none; border-radius: 6px;
                color: #ffffff; font-weight: 500; cursor: pointer; font-size: 0.95rem;
              ">Xác Nhận</button>
            </div>
          </div>
        </div>
      `;

      document.body.insertAdjacentHTML("beforeend", modalHtml);

      const modalElem = document.getElementById("custom-otp-modal");
      const inputElem = document.getElementById("custom-otp-input");
      const btnSubmit = document.getElementById("btn-submit-otp");
      const btnCancel = document.getElementById("btn-cancel-otp");

      inputElem.focus();

      // Xử lý khi nhấn nút Xác Nhận
      btnSubmit.addEventListener("click", () => {
        const val = inputElem.value.trim();
        modalElem.remove();
        resolve(val || null);
      });

      // Xử lý khi nhấn phím Enter trên ô nhập OTP
      inputElem.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          btnSubmit.click();
        }
      });

      // Xử lý khi nhấn nút Hủy
      btnCancel.addEventListener("click", () => {
        modalElem.remove();
        resolve(null);
      });
    });
  }

  // Xử lý gửi OTP và Xác thực Đăng Ký
  async function handleAutoRegisterFlow(formData) {
    const { fullName, email, password, customSheetUrl } = formData;
    const apiUrl = typeof WEB_APP_URL !== "undefined" ? WEB_APP_URL : window.WEB_APP_URL;

    // 1. Kiểm tra nếu không phải Email Giáo Dục -> Hướng dẫn liên hệ Admin
    if (!isEduEmail(email)) {
      alert("⚠️ Email của bạn không phải là Email Giáo Dục (.edu.vn)!\n\nVui lòng liên hệ tác giả qua email: thanhhuynh8989@gmail.com để được cấp quyền và duyệt tài khoản thủ công.");
      return { success: false, handled: true };
    }

    // 2. Gửi yêu cầu lấy mã OTP cho Email Giáo Dục
    try {
      console.log("🚀 [OTP REGISTER] Gửi yêu cầu OTP cho:", email);
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "sendLeaderOTP",
          email: email
        })
      });
      const data = await res.json();

      if (!data.success) {
        alert("Lỗi gửi OTP: " + (data.error || "Không thể gửi email OTP!"));
        return { success: false, handled: true };
      }

      // 3. Hiển thị Modal HTML nhập OTP (Giữ nguyên giao diện dù chuyển app/tab)
      const otpInput = await showOTPModal(email);

      if (!otpInput || otpInput.trim() === "") {
        alert("Bạn đã hủy thao tác nhập mã OTP!");
        return { success: false, handled: true };
      }

      // 4. Gửi mã OTP xác nhận đăng ký lên Backend
      const verifyRes = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          action: "verifyLeaderOTP",
          email: email,
          otp: otpInput.trim(),
          fullName: fullName,
          password: password,
          customSheetUrl: customSheetUrl
        })
      });
      const verifyData = await verifyRes.json();

      if (verifyData.success) {
        alert("🎉 " + verifyData.message + "\nTài khoản của bạn đã được kích hoạt thành công!");
        return { success: true, handled: true };
      } else {
        alert("Xác thực OTP thất bại: " + verifyData.error);
        return { success: false, handled: true };
      }

    } catch (err) {
      alert("Lỗi kết nối máy chủ xác thực OTP: " + err.toString());
      return { success: false, handled: true };
    }
  }

  return {
    isEduEmail,
    handleAutoRegisterFlow
  };
})();
