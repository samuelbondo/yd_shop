import 'package:flutter/material.dart';

class AppFooter extends StatelessWidget {
  final Function(String) onNavigate;

  const AppFooter({
    super.key,
    required this.onNavigate,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      color: const Color(0xFF1F2937),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Main footer content
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Company Info
              _buildCompanySection(),
              const SizedBox(height: 24),
              
              // Quick Links
              _buildQuickLinksSection(),
              const SizedBox(height: 24),
              
              // Customer Service
              _buildCustomerServiceSection(),
              const SizedBox(height: 24),
              
              // Contact Us
              _buildContactSection(),
            ],
          ),
          
          const SizedBox(height: 24),
          
          // Bottom bar
          Container(
            padding: const EdgeInsets.only(top: 16),
            decoration: const BoxDecoration(
              border: Border(
                top: BorderSide(color: Color(0xFF374151)),
              ),
            ),
            child: Column(
              children: [
                const Text(
                  '© 2026 YD Shop. All rights reserved.',
                  style: TextStyle(
                    color: Color(0xFF9CA3AF),
                    fontSize: 12,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _buildFooterLink('Privacy Policy', () {}),
                    const Text(
                      ' • ',
                      style: TextStyle(color: Color(0xFF9CA3AF)),
                    ),
                    _buildFooterLink('Terms of Service', () {}),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCompanySection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(8),
                image: const DecorationImage(
                  image: AssetImage('assets/images/logo.jpeg'),
                  fit: BoxFit.cover,
                ),
              ),
            ),
            const SizedBox(width: 12),
            const Text(
              'YD Shop',
              style: TextStyle(
                color: Colors.white,
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        const Text(
          'Multi-vendor e-commerce platform for Rwanda.',
          style: TextStyle(
            color: Color(0xFFD1D5DB),
            fontSize: 14,
          ),
        ),
        const SizedBox(height: 8),
        const Text(
          'Connecting people across Rwanda with affordable products and reliable delivery services. Shop electronics, fashion, groceries, and more from trusted local vendors.',
          style: TextStyle(
            color: Color(0xFFD1D5DB),
            fontSize: 14,
            height: 1.5,
          ),
        ),
      ],
    );
  }

  Widget _buildQuickLinksSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Quick Links',
          style: TextStyle(
            color: Colors.white,
            fontSize: 16,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 12),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildFooterLink('Shop All', () => onNavigate('home')),
            const SizedBox(height: 8),
            _buildFooterLink('Sell on YD Shop', () => onNavigate('become-vendor')),
            const SizedBox(height: 8),
            _buildFooterLink('Become a Rider', () => onNavigate('become-rider')),
            const SizedBox(height: 8),
            _buildFooterLink("Today's Deals", () => onNavigate('home')),
          ],
        ),
      ],
    );
  }

  Widget _buildCustomerServiceSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Customer Service',
          style: TextStyle(
            color: Colors.white,
            fontSize: 16,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 12),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildFooterLink('Help Center', () => onNavigate('help')),
            const SizedBox(height: 8),
            _buildFooterLink('Track Order', () => onNavigate('orders')),
            const SizedBox(height: 8),
            _buildFooterLink('Returns & Refunds', () => onNavigate('help')),
            const SizedBox(height: 8),
            _buildFooterLink('Payment Methods', () => onNavigate('help')),
            const SizedBox(height: 8),
            _buildFooterLink('FAQs', () => onNavigate('help')),
          ],
        ),
      ],
    );
  }

  Widget _buildContactSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text(
          'Contact Us',
          style: TextStyle(
            color: Colors.white,
            fontSize: 16,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 12),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildContactItem(
              Icons.location_on,
              'Nyanza, Southern Province, Rwanda',
            ),
            const SizedBox(height: 12),
            _buildContactItem(
              Icons.phone,
              '+250 794 047 261',
            ),
            const SizedBox(height: 12),
            _buildContactItem(
              Icons.email,
              'info@youngdevsofficial.com',
            ),
            const SizedBox(height: 12),
            _buildContactItem(
              Icons.chat,
              'Available 24/7 on WhatsApp',
              color: Colors.green,
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildContactItem(IconData icon, String text, {Color? color}) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(
          icon,
          color: color ?? const Color(0xFF60A5FA),
          size: 16,
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Text(
            text,
            style: const TextStyle(
              color: Color(0xFFD1D5DB),
              fontSize: 14,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildFooterLink(String text, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Text(
        text,
        style: const TextStyle(
          color: Color(0xFFD1D5DB),
          fontSize: 14,
          decoration: TextDecoration.underline,
          decorationColor: Color(0xFFD1D5DB),
        ),
      ),
    );
  }
}