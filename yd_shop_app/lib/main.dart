import 'package:flutter/material.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  await Supabase.initialize(
    url: 'https://mjopdcgjmjmvnabsoedf.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1qb3BkY2dqbWptdm5hYnNvZWRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjY0ODY4MjIsImV4cCI6MjA4MjA2MjgyMn0.G0nqRJRl8Iay8X0O2Bsv7AiXA6jr6X6XMsJbYg5KBp8',
  );

  runApp(const YDShopApp());
}

class YDShopApp extends StatelessWidget {
  const YDShopApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'YD Shop - Rwanda Student Marketplace',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        primarySwatch: Colors.blue,
        primaryColor: const Color(0xFF2563EB),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF2563EB),
          brightness: Brightness.light,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.white,
          foregroundColor: Colors.black,
          elevation: 1,
        ),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFF2563EB),
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(8),
            ),
          ),
        ),
        inputDecorationTheme: InputDecorationTheme(
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(8),
            borderSide: const BorderSide(color: Color(0xFF2563EB)),
          ),
        ),
      ),
      home: const AppLayout(),
    );
  }
}

class AppLayout extends StatefulWidget {
  const AppLayout({super.key});

  @override
  State<AppLayout> createState() => _AppLayoutState();
}

class _AppLayoutState extends State<AppLayout> {
  String _currentPage = 'home';
  
  void _navigateToPage(String page) {
    setState(() {
      _currentPage = page;
    });
  }

  Widget _getCurrentPage() {
    switch (_currentPage) {
      case 'home':
        return HomeScreen(onNavigate: _navigateToPage);
      case 'auth':
        return AuthScreen(onNavigate: _navigateToPage);
      case 'help':
        return HelpScreen(onNavigate: _navigateToPage);
      default:
        return HomeScreen(onNavigate: _navigateToPage);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          AppHeader(onNavigate: _navigateToPage, currentPage: _currentPage),
          Expanded(child: _getCurrentPage()),
        ],
      ),
    );
  }
}

class AppHeader extends StatelessWidget {
  final Function(String) onNavigate;
  final String currentPage;

  const AppHeader({super.key, required this.onNavigate, required this.currentPage});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF2563EB), Color(0xFF1D4ED8)],
        ),
      ),
      child: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              GestureDetector(
                onTap: () => onNavigate('home'),
                child: const Row(
                  children: [
                    Icon(Icons.store, color: Colors.white, size: 24),
                    SizedBox(width: 8),
                    Text(
                      'YD Shop',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
              const Spacer(),
              IconButton(
                onPressed: () => onNavigate('auth'),
                icon: const Icon(Icons.person, color: Colors.white),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class HomeScreen extends StatelessWidget {
  final Function(String) onNavigate;

  const HomeScreen({super.key, required this.onNavigate});

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      child: Column(
        children: [
          _buildHeroBanner(),
          _buildFeaturesSection(),
          _buildCategoriesSection(),
          _buildProductsSection(),
        ],
      ),
    );
  }

  Widget _buildHeroBanner() {
    return Container(
      height: 300,
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF2563EB), Color(0xFF059669)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: const Center(
        child: Padding(
          padding: EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                'Welcome to YD Shop',
                style: TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                  color: Colors.white,
                ),
                textAlign: TextAlign.center,
              ),
              SizedBox(height: 16),
              Text(
                "Rwanda's Student Marketplace",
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
    );
  }

  Widget _buildFeaturesSection() {
    final features = [
      {'icon': Icons.local_shipping, 'title': 'Fast Delivery', 'desc': 'Same-day delivery'},
      {'icon': Icons.security, 'title': 'Secure Payment', 'desc': 'MTN & Airtel'},
      {'icon': Icons.access_time, 'title': '24/7 Support', 'desc': 'Always here to help'},
      {'icon': Icons.credit_card, 'title': 'Best Prices', 'desc': 'Student-friendly'},
    ];

    return Container(
      padding: const EdgeInsets.all(24),
      color: Colors.white,
      child: GridView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
          crossAxisCount: 2,
          crossAxisSpacing: 16,
          mainAxisSpacing: 16,
          childAspectRatio: 2.5,
        ),
        itemCount: features.length,
        itemBuilder: (context, index) {
          final feature = features[index];
          return Row(
            children: [
              Container(
                width: 48,
                height: 48,
                decoration: BoxDecoration(
                  color: const Color(0xFF2563EB).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  feature['icon'] as IconData,
                  color: const Color(0xFF2563EB),
                  size: 24,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      feature['title'] as String,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 14,
                      ),
                    ),
                    Text(
                      feature['desc'] as String,
                      style: const TextStyle(
                        color: Colors.grey,
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _buildCategoriesSection() {
    return Container(
      padding: const EdgeInsets.all(24),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Categories',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
            ),
          ),
          SizedBox(height: 16),
          Text('Electronics • Fashion • Books • Food • Sports'),
        ],
      ),
    );
  }

  Widget _buildProductsSection() {
    return Container(
      padding: const EdgeInsets.all(24),
      child: const Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Featured Products',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
            ),
          ),
          SizedBox(height: 16),
          Text('Loading products...'),
        ],
      ),
    );
  }
}

class AuthScreen extends StatefulWidget {
  final Function(String) onNavigate;

  const AuthScreen({super.key, required this.onNavigate});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  String _mode = 'login';
  final Map<String, String> _formData = {};
  bool _showPassword = false;
  bool _isLoading = false;
  String _error = '';
  String _success = '';

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          colors: [Color(0xFF2563EB), Color(0xFF1D4ED8), Color(0xFF10B981)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              Row(
                children: [
                  GestureDetector(
                    onTap: () => widget.onNavigate('home'),
                    child: const Row(
                      children: [
                        Icon(Icons.arrow_back, color: Colors.white70),
                        SizedBox(width: 8),
                        Text('Back to Home', style: TextStyle(color: Colors.white70)),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 40),
              Container(
                padding: const EdgeInsets.all(32),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.1),
                      blurRadius: 20,
                      offset: const Offset(0, 10),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    Container(
                      width: 80,
                      height: 80,
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(12),
                        color: const Color(0xFF3B82F6),
                      ),
                      child: const Icon(Icons.store, color: Colors.white, size: 40),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      _getTitle(),
                      style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      _getSubtitle(),
                      style: const TextStyle(color: Color(0xFF6B7280)),
                    ),
                    const SizedBox(height: 32),
                    if (_success.isNotEmpty)
                      Container(
                        margin: const EdgeInsets.only(bottom: 16),
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: Colors.green[50],
                          border: Border.all(color: Colors.green[200]!),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(_success, style: TextStyle(color: Colors.green[600], fontSize: 14)),
                      ),
                    if (_error.isNotEmpty)
                      Container(
                        margin: const EdgeInsets.only(bottom: 16),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: Colors.red[50],
                          border: Border.all(color: Colors.red[200]!),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(_error, style: TextStyle(color: Colors.red[600], fontSize: 14)),
                      ),
                    _buildForm(),
                    const SizedBox(height: 24),
                    _buildModeToggle(),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  String _getTitle() {
    switch (_mode) {
      case 'login': return 'Welcome Back!';
      case 'register': return 'Create Account';
      case 'forgot-password': return 'Reset Your Password';
      default: return 'Welcome!';
    }
  }

  String _getSubtitle() {
    switch (_mode) {
      case 'login': return 'Sign in to continue shopping';
      case 'register': return 'Join YD Shop today';
      case 'forgot-password': return 'Enter your email to receive a reset link';
      default: return '';
    }
  }

  Widget _buildForm() {
    return Column(
      children: [
        if (_mode == 'register') ...[
          _buildTextField('Full Name', Icons.person, 'fullName', 'John Doe'),
          const SizedBox(height: 16),
        ],
        _buildTextField('Email', Icons.email, 'email', 'you@example.com'),
        const SizedBox(height: 16),
        if (_mode != 'forgot-password') ...[
          _buildTextField('Password', Icons.lock, 'password', '••••••••', isPassword: true),
          const SizedBox(height: 16),
        ],
        if (_mode == 'register') ...[
          _buildTextField('Confirm Password', Icons.lock, 'confirmPassword', '••••••••', isPassword: true),
          const SizedBox(height: 16),
        ],
        SizedBox(
          width: double.infinity,
          child: ElevatedButton(
            onPressed: _isLoading ? null : _handleSubmit,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF3B82F6),
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(vertical: 16),
            ),
            child: Text(
              _isLoading ? 'Please wait...' : _getButtonText(),
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
            ),
          ),
        ),
      ],
    );
  }

  String _getButtonText() {
    switch (_mode) {
      case 'login': return 'Sign In';
      case 'register': return 'Create Account';
      case 'forgot-password': return 'Send Reset Link';
      default: return 'Submit';
    }
  }

  Widget _buildModeToggle() {
    if (_mode != 'forgot-password') {
      return Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(_mode == 'login' ? "Don't have an account?" : 'Already have an account?'),
              const SizedBox(width: 8),
              GestureDetector(
                onTap: () => setState(() {
                  _mode = _mode == 'login' ? 'register' : 'login';
                  _error = '';
                  _success = '';
                }),
                child: Text(
                  _mode == 'login' ? 'Sign Up' : 'Sign In',
                  style: const TextStyle(color: Color(0xFF3B82F6), fontWeight: FontWeight.w600),
                ),
              ),
            ],
          ),
          if (_mode == 'login') ...[
            const SizedBox(height: 16),
            GestureDetector(
              onTap: () => setState(() {
                _mode = 'forgot-password';
                _error = '';
                _success = '';
              }),
              child: const Text('Forgot password?', style: TextStyle(color: Color(0xFF3B82F6))),
            ),
          ],
        ],
      );
    } else {
      return Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Text('Remember your password?'),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: () => setState(() {
              _mode = 'login';
              _error = '';
              _success = '';
            }),
            child: const Text('Sign In', style: TextStyle(color: Color(0xFF3B82F6), fontWeight: FontWeight.w600)),
          ),
        ],
      );
    }
  }

  Widget _buildTextField(String label, IconData icon, String key, String placeholder, {bool isPassword = false}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(fontWeight: FontWeight.w500)),
        const SizedBox(height: 4),
        TextField(
          onChanged: (value) => _formData[key] = value,
          obscureText: isPassword && !_showPassword,
          decoration: InputDecoration(
            hintText: placeholder,
            prefixIcon: Icon(icon, color: const Color(0xFF9CA3AF)),
            suffixIcon: isPassword
                ? IconButton(
                    onPressed: () => setState(() => _showPassword = !_showPassword),
                    icon: Icon(_showPassword ? Icons.visibility_off : Icons.visibility),
                  )
                : null,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(8),
              borderSide: const BorderSide(color: Color(0xFF3B82F6), width: 2),
            ),
          ),
        ),
      ],
    );
  }

  void _handleSubmit() async {
    setState(() {
      _error = '';
      _success = '';
      _isLoading = true;
    });

    try {
      if (_mode == 'forgot-password') {
        if (_formData['email']?.isEmpty ?? true) throw 'Please enter your email address';
        await Future.delayed(const Duration(seconds: 2));
        setState(() => _success = 'Reset email sent! Check your inbox.');
        Future.delayed(const Duration(seconds: 3), () => setState(() {
          _mode = 'login';
          _success = '';
        }));
      } else if (_mode == 'login') {
        if (_formData['email']?.isEmpty ?? true) throw 'Please enter your email';
        if (_formData['password']?.isEmpty ?? true) throw 'Please enter your password';
        await Future.delayed(const Duration(seconds: 2));
        setState(() => _success = 'Login successful! Welcome back.');
        Future.delayed(const Duration(seconds: 2), () => widget.onNavigate('home'));
      } else {
        if (_formData['fullName']?.isEmpty ?? true) throw 'Please enter your full name';
        if (_formData['email']?.isEmpty ?? true) throw 'Please enter your email';
        if (_formData['password'] != _formData['confirmPassword']) throw 'Passwords do not match';
        await Future.delayed(const Duration(seconds: 2));
        setState(() => _success = 'Registration successful! Please check your email.');
        Future.delayed(const Duration(seconds: 5), () => setState(() {
          _mode = 'login';
          _success = '';
        }));
      }
    } catch (e) {
      setState(() => _error = e.toString());
    } finally {
      setState(() => _isLoading = false);
    }
  }
}

class HelpScreen extends StatelessWidget {
  final Function(String) onNavigate;

  const HelpScreen({super.key, required this.onNavigate});

  @override
  Widget build(BuildContext context) {
    return const Center(
      child: Text('Help Center Page', style: TextStyle(fontSize: 24)),
    );
  }
}