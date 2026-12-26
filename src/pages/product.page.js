// Product details page.
class ProductPage {
  constructor(page) {
    this.page = page;
    this.name = page.getByTestId('product-name');
    this.price = page.getByTestId('unit-price');
    this.description = page.getByTestId('product-description');
    this.quantity = page.getByTestId('quantity');
    this.addToCart = page.getByTestId('add-to-cart');
    this.addToFavorites = page.getByTestId('add-to-favorites');
    this.outOfStock = page.getByTestId('out-of-stock');
  }
  async goto(id) { await this.page.goto(`/product/${id}`); }
}
module.exports = { ProductPage };
