// Customer registration page.
class RegisterPage {
  constructor(page) {
    this.page = page;
    const t = (id) => page.getByTestId(id);
    this.firstName = t('first-name'); this.lastName = t('last-name'); this.dob = t('dob');
    this.country = t('country'); this.postalCode = t('postal_code'); this.houseNumber = t('house_number');
    this.street = t('street'); this.city = t('city'); this.state = t('state');
    this.phone = t('phone'); this.email = t('email'); this.password = t('password');
    this.submit = t('register-submit');
  }
  async goto() { await this.page.goto('/auth/register'); }
  /** Fills the form; street, city and state are filled by the app's own postcode lookup. */
  async fill(u, address) {
    await this.firstName.fill(u.first_name); await this.lastName.fill(u.last_name); await this.dob.fill(u.dob);
    await this.country.selectOption(address.country); await this.postalCode.fill(address.postcode); await this.houseNumber.fill(address.house_number);
    await this.phone.fill(u.phone); await this.email.fill(u.email); await this.password.fill(u.password);
  }
}
module.exports = { RegisterPage };
