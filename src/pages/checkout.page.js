// Checkout: step 1 cart, step 2 sign in, step 3 billing address, step 4 payment.
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

class CheckoutPage {
  constructor(page) {
    this.page = page;
    const t = (id) => page.getByTestId(id);
    // step 1
    this.titles = t('product-title'); this.quantities = t('product-quantity'); this.linePrices = t('line-price'); this.cartTotal = t('cart-total');
    this.proceed1 = t('proceed-1');
    // step 2
    this.loginEmail = t('email'); this.loginPassword = t('password'); this.loginSubmit = t('login-submit'); this.proceed2 = t('proceed-2');
    // step 3
    this.country = t('country'); this.postalCode = t('postal_code'); this.houseNumber = t('house_number');
    this.street = t('street'); this.city = t('city'); this.state = t('state'); this.proceed3 = t('proceed-3');
    // step 4
    this.paymentMethod = t('payment-method'); this.finish = t('finish'); this.paymentSuccess = t('payment-success-message');
    this.orderConfirmation = page.getByText(/Thanks for your order! Your invoice number is INV-\d{10}\./);
  }
  async goto() { await this.page.goto('/checkout'); }

  /** The cart line of a product, found by its exact name. */
  line(name) {
    const title = this.titles.filter({ hasText: new RegExp(`^\\s*${escapeRegExp(name)}\\s*$`) });
    const row = this.page.getByRole('row').filter({ has: title });
    // The remove control has no data-test, no role and no accessible name; it is the only anchor of the row.
    return { row, quantity: row.getByTestId('product-quantity'), price: row.getByTestId('product-price'), linePrice: row.getByTestId('line-price'), remove: row.locator('a') };
  }

  /**
   * Types country, postal code and house number; the app then looks the street, city and state up.
   * Seen live: (1) the app sends 2 lookup requests for 1 typed address; (2) when the profile of the customer
   * arrives after the typing, the app empties the typed fields and sends no lookup. So the method waits until
   * every lookup that was sent is answered, for at most 5 seconds, and types again when the fields were emptied.
   */
  async fillBilling(address) {
    const isLookup = (r) => r.url().includes('/postcode-lookup');
    let sent = 0;
    let answered = 0;
    const count = (request) => { if (isLookup(request)) sent++; };
    this.page.on('request', count);
    try {
      for (let attempt = 1; attempt <= 3; attempt++) {
        const allAnswered = this.page.waitForResponse((r) => isLookup(r) && ++answered >= sent, { timeout: 5000 }).catch(() => null);
        await this.country.selectOption(address.country);
        await this.postalCode.fill(address.postcode);
        await this.houseNumber.fill(address.house_number);
        await this.houseNumber.blur();
        await allAnswered;
        const kept = await this.postalCode.inputValue() === address.postcode && await this.houseNumber.inputValue() === address.house_number;
        if (kept && await this.state.inputValue() !== '') return;
      }
    } finally {
      this.page.off('request', count);
    }
  }
  /** From the cart (step 1) to step 3 as a signed-in customer. */
  async toAddress() { await this.proceed1.click(); await this.proceed2.click(); }
  /** From the cart (step 1) to step 4 with the lookup address. */
  async toPayment(address) { await this.toAddress(); await this.fillBilling(address); await this.proceed3.click(); }
}
module.exports = { CheckoutPage };
