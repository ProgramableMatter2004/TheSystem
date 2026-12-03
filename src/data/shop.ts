// Items in the System Shop. Bought with Gold, which quests pay out.
// More items (themes, auras, loot) come with the rewards update.
export interface ShopItem {
  id: string
  name: string
  description: string
  price: number
}

export const SHOP_ITEMS: ShopItem[] = [
  {
    id: 'body-scan',
    name: 'Body Scan',
    description: 'A holographic wireframe of your body with each stat pinned where it trains. Switch between it and the radar on Home.',
    price: 500,
  },
]
