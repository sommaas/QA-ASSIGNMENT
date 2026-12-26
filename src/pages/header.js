// Header shared by all pages.
class Header {
  constructor(page) {
    this.page = page;
    this.home = page.getByTestId('nav-home');
    this.signIn = page.getByTestId('nav-sign-in');
    this.userMenu = page.getByTestId('nav-menu');
    this.signOut = page.getByTestId('nav-sign-out');
    this.cartLink = page.getByTestId('nav-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
  }
  async logout() { await this.userMenu.click(); await this.signOut.click(); }
}
module.exports = { Header };
