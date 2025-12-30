import React, { createContext, useContext, useState } from 'react';

const CartContext = createContext({
  items: [],
  getItemCount: () => 0,
  addItem: (product: any) => {},
  removeItem: (productId: string) => {},
  clearCart: () => {}
});

export const useCart = () => useContext(CartContext);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState([]);

  const getItemCount = () => items.length;
  const addItem = (product: any) => {};
  const removeItem = (productId: string) => {};
  const clearCart = () => setItems([]);

  return (
    <CartContext.Provider value={{ items, getItemCount, addItem, removeItem, clearCart }}>
      {children}
    </CartContext.Provider>
  );
};