/** @param {unknown} password */
function checkNewPassword(password) {
  if (typeof password !== 'string' || Array.from(password).length < 15 || password.trim() === '') {
    return 'رمز عبور باید حداقل ۱۵ نویسه داشته باشد.';
  }
  if (new TextEncoder().encode(password).length > 72) {
    return 'رمز عبور در UTF-8 نباید بیشتر از ۷۲ بایت باشد.';
  }
  return null;
}

exports.checkNewPassword = checkNewPassword;
