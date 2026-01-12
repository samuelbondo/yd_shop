import 'package:flutter/material.dart';

class HelpCenterScreen extends StatelessWidget {
  final Function(String) onNavigate;
  
  const HelpCenterScreen({super.key, required this.onNavigate});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF9FAFB),
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 1,
        leading: IconButton(
          onPressed: () => onNavigate('home'),
          icon: const Icon(Icons.arrow_back, color: Colors.black),
        ),
        title: const Text(
          'Help Center',
          style: TextStyle(color: Colors.black, fontWeight: FontWeight.bold),
        ),
      ),
      body: SingleChildScrollView(
        child: Column(
          children: [
            // Header
            Container(
              width: double.infinity,
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [Color(0xFF2563EB), Color(0xFF059669)],
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                ),
              ),
              child: const Padding(
                padding: EdgeInsets.all(32),
                child: Column(
                  children: [
                    Icon(Icons.help_center, color: Colors.white, size: 64),
                    SizedBox(height: 16),
                    Text(
                      'How can we help you?',
                      style: TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.bold,
                        color: Colors.white,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    SizedBox(height: 8),
                    Text(
                      'Find answers to common questions or contact our support team',
                      style: TextStyle(
                        fontSize: 16,
                        color: Colors.white,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ],
                ),
              ),
            ),
            
            // Contact Options
            Container(
              color: Colors.white,
              padding: const EdgeInsets.all(24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Contact Us',
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF111827),
                    ),
                  ),
                  const SizedBox(height: 16),
                  _buildContactCard(
                    Icons.phone,
                    'Phone Support',
                    '+250 794 047 261',
                    'Available 24/7',
                    const Color(0xFF2563EB),
                  ),
                  _buildContactCard(
                    Icons.email,
                    'Email Support',
                    'info@youngdevsofficial.com',
                    'Response within 24 hours',
                    const Color(0xFF059669),
                  ),
                  _buildContactCard(
                    Icons.chat,
                    'WhatsApp',
                    '+250 794 047 261',
                    'Instant messaging support',
                    const Color(0xFF25D366),
                  ),
                ],
              ),
            ),
            
            const SizedBox(height: 8),
            
            // FAQ Section
            Container(
              color: Colors.white,
              padding: const EdgeInsets.all(24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Frequently Asked Questions',
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF111827),
                    ),
                  ),
                  const SizedBox(height: 16),
                  _buildFAQItem(
                    'How do I place an order?',
                    'Browse products, add items to cart, and proceed to checkout. You can pay using MTN MoMo or Airtel Money.',
                  ),
                  _buildFAQItem(
                    'What are the delivery areas?',
                    'We deliver to Nyanza, Huye, and Kigali. Same-day delivery is available in Nyanza and Huye.',
                  ),
                  _buildFAQItem(
                    'How can I become a vendor?',
                    'Click on \"Sell on YD Shop\" and fill out the vendor application form. Our team will review and approve your application.',
                  ),
                  _buildFAQItem(
                    'What payment methods do you accept?',
                    'We accept MTN MoMo, Airtel Money, and bank transfers for vendor payments.',
                  ),
                  _buildFAQItem(
                    'How do I track my order?',
                    'You will receive SMS updates on your order status. You can also check your order history in your account.',
                  ),
                  _buildFAQItem(
                    'What is your return policy?',
                    'We offer returns within 7 days of delivery for damaged or incorrect items. Contact support to initiate a return.',
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildContactCard(IconData icon, String title, String contact, String description, Color color) {
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        border: Border.all(color: const Color(0xFFE5E7EB)),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: color, size: 24),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: Color(0xFF111827),
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  contact,
                  style: TextStyle(
                    fontSize: 14,
                    color: color,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                Text(
                  description,
                  style: const TextStyle(
                    fontSize: 12,
                    color: Color(0xFF6B7280),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFAQItem(String question, String answer) {
    return ExpansionTile(
      title: Text(
        question,
        style: const TextStyle(
          fontSize: 16,
          fontWeight: FontWeight.w600,
          color: Color(0xFF111827),
        ),
      ),
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          child: Text(
            answer,
            style: const TextStyle(
              fontSize: 14,
              color: Color(0xFF6B7280),
              height: 1.5,
            ),
          ),
        ),
      ],
    );
  }
}