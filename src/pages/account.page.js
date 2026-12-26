// My account: overview, profile, invoices.
class AccountPage {
  constructor(page) {
    this.page = page;
    const t = (id) => page.getByTestId(id);
    this.tiles = { favorites: t('nav-favorites'), profile: t('nav-profile'), invoices: t('nav-invoices'), messages: t('nav-messages') };
    this.currentPassword = t('current-password'); this.newPassword = t('new-password'); this.newPasswordConfirm = t('new-password-confirm');
    this.changePasswordSubmit = t('change-password-submit');
    this.firstName = t('first-name');
    this.invoiceRows = page.getByRole('row');
    this.invoiceHeaders = page.getByRole('columnheader');
  }
  async gotoProfile() { await this.page.goto('/account/profile'); }
  invoiceRow(number) { return this.invoiceRows.filter({ hasText: number }); }
  async gotoInvoices() { await this.page.goto('/account/invoices'); }
}
module.exports = { AccountPage };
