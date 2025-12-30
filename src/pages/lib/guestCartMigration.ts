import { CartService } from './cartService';

export class GuestCartMigration {
  static async migrateGuestCartToUser(userId: string) {
    try {
      const guestCart = localStorage.getItem('guest_cart');
      if (!guestCart) return;

      const guestItems = JSON.parse(guestCart);
      
      // Add each guest item to user's database cart
      for (const item of guestItems) {
        await CartService.addToCart(
          userId, 
          item.product.id, 
          item.quantity, 
          item.variant?.id
        );
      }

      // Clear guest cart after migration
      localStorage.removeItem('guest_cart');
      
      return { success: true };
    } catch (error) {
      console.error('Failed to migrate guest cart:', error);
      return { success: false, error: error.message };
    }
  }
}