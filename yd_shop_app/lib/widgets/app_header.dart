import 'package:flutter/material.dart';

class AppHeader extends StatefulWidget implements PreferredSizeWidget {
  final Function(String) onNavigate;
  final String currentPage;
  final VoidCallback? onCartTap;
  final VoidCallback? onSearchTap;
  final int cartCount;
  final int notificationCount;

  const AppHeader({
    super.key,
    required this.onNavigate,
    required this.currentPage,
    this.onCartTap,
    this.onSearchTap,
    this.cartCount = 0,
    this.notificationCount = 0,
  });

  @override
  Size get preferredSize => const Size.fromHeight(120);

  @override
  State<AppHeader> createState() => _AppHeaderState();
}

class _AppHeaderState extends State<AppHeader> {
  final TextEditingController _searchController = TextEditingController();

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 120,
      color: Colors.white,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Top bar
          Container(
            height: 40,
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFF2563EB), Color(0xFF1D4ED8)],
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.location_on, color: Colors.white, size: 16),
                      SizedBox(width: 4),
                      Text(
                        'Delivering to Nyanza, Huye, Kigali',
                        style: TextStyle(color: Colors.white, fontSize: 12),
                      ),
                    ],
                  ),
                  Row(
                    children: [
                      _buildTopBarLink('Shop', () => widget.onNavigate('home')),
                      const Text(' | ', style: TextStyle(color: Colors.white)),
                      _buildTopBarLink('Help', () => widget.onNavigate('help')),
                      const Text(' | ', style: TextStyle(color: Colors.white)),
                      _buildTopBarLink('Sell', () => widget.onNavigate('become-vendor')),
                      const Text(' | ', style: TextStyle(color: Colors.white)),
                      _buildTopBarLink('Rider', () => widget.onNavigate('become-rider')),
                    ],
                  ),
                ],
              ),
            ),
          ),
          // Main header
          Container(
            height: 80,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Row(
              children: [
                // Logo
                GestureDetector(
                  onTap: () => widget.onNavigate('home'),
                  child: Row(
                    children: [
                      Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(8),
                          color: Colors.blue,
                        ),
                        child: const Icon(
                          Icons.store,
                          color: Colors.white,
                          size: 24,
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(
                            'YD Shop',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                              color: Colors.black,
                            ),
                          ),
                          Text(
                            "Rwanda's Student Marketplace",
                            style: TextStyle(
                              fontSize: 10,
                              color: Colors.grey,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 16),
                // Search bar
                Expanded(
                  child: Container(
                    height: 40,
                    decoration: BoxDecoration(
                      border: Border.all(color: Colors.grey[300]!),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _searchController,
                            decoration: const InputDecoration(
                              hintText: 'Search products, vendors...',
                              border: InputBorder.none,
                              contentPadding: EdgeInsets.symmetric(horizontal: 12),
                            ),
                            onSubmitted: (value) {
                              if (widget.onSearchTap != null) {
                                widget.onSearchTap!();
                              }
                            },
                          ),
                        ),
                        Container(
                          width: 40,
                          height: 40,
                          decoration: const BoxDecoration(
                            color: Color(0xFF2563EB),
                            borderRadius: BorderRadius.only(
                              topRight: Radius.circular(8),
                              bottomRight: Radius.circular(8),
                            ),
                          ),
                          child: const Icon(
                            Icons.search,
                            color: Colors.white,
                            size: 20,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                // Right side icons
                Row(
                  children: [
                    // Notifications
                    _buildIconButton(
                      Icons.notifications_outlined,
                      widget.notificationCount,
                      () => widget.onNavigate('notifications'),
                    ),
                    const SizedBox(width: 8),
                    // Cart
                    _buildIconButton(
                      Icons.shopping_cart_outlined,
                      widget.cartCount,
                      widget.onCartTap ?? () => widget.onNavigate('cart'),
                    ),
                    const SizedBox(width: 8),
                    // User menu
                    PopupMenuButton<String>(
                      icon: const CircleAvatar(
                        radius: 16,
                        backgroundColor: Color(0xFFE3F2FD),
                        child: Icon(
                          Icons.person,
                          color: Color(0xFF2563EB),
                          size: 20,
                        ),
                      ),
                      onSelected: (value) {
                        widget.onNavigate(value);
                      },
                      itemBuilder: (context) => [
                        const PopupMenuItem(
                          value: 'orders',
                          child: Row(
                            children: [
                              Icon(Icons.receipt_long),
                              SizedBox(width: 8),
                              Text('My Orders'),
                            ],
                          ),
                        ),
                        const PopupMenuItem(
                          value: 'customer-dashboard',
                          child: Row(
                            children: [
                              Icon(Icons.dashboard),
                              SizedBox(width: 8),
                              Text('My Dashboard'),
                            ],
                          ),
                        ),
                        const PopupMenuDivider(),
                        const PopupMenuItem(
                          value: 'auth',
                          child: Row(
                            children: [
                              Icon(Icons.logout, color: Colors.red),
                              SizedBox(width: 8),
                              Text('Sign Out', style: TextStyle(color: Colors.red)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTopBarLink(String text, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Text(
        text,
        style: const TextStyle(
          color: Colors.white,
          fontSize: 12,
          decoration: TextDecoration.underline,
          decorationColor: Colors.white,
        ),
      ),
    );
  }

  Widget _buildIconButton(IconData icon, int count, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Stack(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            child: Icon(
              icon,
              color: Colors.grey[600],
              size: 24,
            ),
          ),
          if (count > 0)
            Positioned(
              right: 0,
              top: 0,
              child: Container(
                padding: const EdgeInsets.all(2),
                decoration: const BoxDecoration(
                  color: Colors.red,
                  shape: BoxShape.circle,
                ),
                constraints: const BoxConstraints(
                  minWidth: 16,
                  minHeight: 16,
                ),
                child: Text(
                  count > 9 ? '9+' : count.toString(),
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                  ),
                  textAlign: TextAlign.center,
                ),
              ),
            ),
        ],
      ),
    );
  }
}