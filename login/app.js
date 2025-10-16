(function () {
  const form = document.getElementById("login-form");
  if (!form) {
    return;
  }

  const emailInput = /** @type {HTMLInputElement} */ (document.getElementById("email"));
  const passwordInput = /** @type {HTMLInputElement} */ (document.getElementById("password"));
  const submitButton = /** @type {HTMLButtonElement} */ (document.getElementById("submit-button"));
  const formFeedback = document.getElementById("form-feedback");
  const emailFeedback = document.getElementById("email-feedback");
  const passwordFeedback = document.getElementById("password-feedback");

  emailInput.setAttribute("aria-invalid", "false");
  passwordInput.setAttribute("aria-invalid", "false");

  if (typeof validator === "undefined") {
    console.warn("validator.js が読み込まれていないため、フォールバック検証を使用します。");
  }

  function setFieldError(field, message, feedbackEl) {
    const feedback = feedbackEl;
    if (!feedback) return;
    field.setAttribute("aria-invalid", message ? "true" : "false");
    feedback.textContent = message;
  }

  function clearFormFeedback() {
    if (formFeedback) {
      formFeedback.textContent = "";
      formFeedback.classList.remove("success");
    }
  }

  function showSuccess(message) {
    if (!formFeedback) return;
    formFeedback.textContent = message;
    formFeedback.classList.add("success");
  }

  function validateEmail(value) {
    if (typeof validator !== "undefined" && validator.isEmail) {
      return validator.isEmail(value);
    }

    // Fallback: minimal regex-based validation
    const emailPattern = /\S+@\S+\.\S+/;
    return emailPattern.test(value);
  }

  function validatePassword(value) {
    if (typeof value !== "string") {
      return false;
    }

    if (value.length < 8) {
      return false;
    }

    return true;
  }

  function updateButtonState() {
    const emailValid = validateEmail(emailInput.value.trim());
    const passwordValid = validatePassword(passwordInput.value);
    submitButton.disabled = !(emailValid && passwordValid);
  }

  function handleInput(event) {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }

    clearFormFeedback();

    if (target === emailInput) {
      const value = target.value.trim();
      let message = "";
      if (value === "") {
        message = "メールアドレスを入力してください";
      } else if (!validateEmail(value)) {
        message = "有効なメールアドレスを入力してください";
      }
      setFieldError(target, message, emailFeedback);
    }

    if (target === passwordInput) {
      const value = target.value;
      let message = "";
      if (value === "") {
        message = "パスワードを入力してください";
      } else if (!validatePassword(value)) {
        message = "パスワードは8文字以上で入力してください";
      }
      setFieldError(target, message, passwordFeedback);
    }

    updateButtonState();
  }

  function handleSubmit(event) {
    event.preventDefault();
    clearFormFeedback();

    const emailValue = emailInput.value.trim();
    const passwordValue = passwordInput.value;

    let emailError = "";
    let passwordError = "";

    if (emailValue === "") {
      emailError = "メールアドレスを入力してください";
    } else if (!validateEmail(emailValue)) {
      emailError = "有効なメールアドレスを入力してください";
    }

    if (passwordValue === "") {
      passwordError = "パスワードを入力してください";
    } else if (!validatePassword(passwordValue)) {
      passwordError = "パスワードは8文字以上で入力してください";
    }

    setFieldError(emailInput, emailError, emailFeedback);
    setFieldError(passwordInput, passwordError, passwordFeedback);

    if (emailError || passwordError) {
      submitButton.disabled = true;
      if (formFeedback) {
        formFeedback.textContent = "入力内容を確認してください";
      }
      return;
    }

    submitButton.disabled = false;
    showSuccess("ログイン情報を受け付けました（ダミー処理）");
    form.reset();
    emailInput.setAttribute("aria-invalid", "false");
    passwordInput.setAttribute("aria-invalid", "false");
    setFieldError(emailInput, "", emailFeedback);
    setFieldError(passwordInput, "", passwordFeedback);
    updateButtonState();
  }

  form.addEventListener("submit", handleSubmit);
  form.addEventListener("input", handleInput, true);

  updateButtonState();
})();
