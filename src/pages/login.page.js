// Login page and the forgot-password page.
class LoginPage {
  constructor(page) {
    this.page = page;
    this.email = page.getByTestId('email');
    this.password = page.getByTestId('password');
    this.submit = page.getByTestId('login-submit');
    this.emailError = page.getByTestId('email-error');
    this.passwordError = page.getByTestId('password-error');
    this.loginError = page.getByTestId('login-error');
    this.forgotSubmit = page.getByTestId('forgot-password-submit');
  }
  async goto() { await this.page.goto('/auth/login'); }
  async gotoForgotPassword() { await this.page.goto('/auth/forgot-password'); }
  async login(email, password) { await this.email.fill(email); await this.password.fill(password); await this.submit.click(); }
}
module.exports = { LoginPage };
