import 'package:flutter/material.dart';
import '../../services/account_creation_service.dart';

class CreateAccountScreen extends StatefulWidget {
  final Function(String) onNavigate;
  final String? token;

  const CreateAccountScreen({
    super.key,
    required this.onNavigate,
    this.token,
  });

  @override
  State<CreateAccountScreen> createState() => _CreateAccountScreenState();
}

class _CreateAccountScreenState extends State<CreateAccountScreen> {
  final _fullNameController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  
  bool _showPassword = false;
  bool _isLoading = true;
  bool _isCreating = false;
  bool _success = false;
  String? _error;
  Map<String, dynamic>? _tokenData;

  @override
  void initState() {
    super.initState();
    _validateToken();
  }

  Future<void> _validateToken() async {
    if (widget.token == null) {
      setState(() {
        _error = 'Invalid access. Account creation link is required.';
        _isLoading = false;
      });
      return;
    }

    try {
      final result = await AccountCreationService.validateToken(widget.token!);
      
      if (result['success'] == true && result['tokenData'] != null) {
        setState(() {
          _tokenData = result['tokenData'];
          _fullNameController.text = result['tokenData']['email']?.split('@')[0] ?? '';
          _isLoading = false;
        });
      } else {
        setState(() {
          _error = result['error'] ?? 'Invalid or expired token';
          _isLoading = false;
        });
      }
    } catch (err) {
      setState(() {
        _error = 'Failed to validate token';
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isLoading) {
      return _buildLoadingView();
    }

    if (_success) {
      return _buildSuccessView();
    }

    if (_error != null && _tokenData == null) {
      return _buildErrorView();
    }

    return _buildFormView();
  }

  Widget _buildLoadingView() {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Colors.blue, Colors.green],
          ),
        ),
        child: const Center(
          child: Card(
            margin: EdgeInsets.all(24),
            child: Padding(
              padding: EdgeInsets.all(32),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  CircularProgressIndicator(),
                  SizedBox(height: 16),
                  Text('Validating your account creation link...'),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSuccessView() {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Colors.blue, Colors.green],
          ),
        ),
        child: Center(
          child: Card(
            margin: const EdgeInsets.all(24),
            child: Padding(
              padding: const EdgeInsets.all(32),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.check_circle,
                    size: 80,
                    color: Colors.green,
                  ),
                  const SizedBox(height: 24),
                  const Text(
                    'Account Created Successfully!',
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Your ${_tokenData?['role']} account has been created. You can now sign in and access your dashboard.',
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 16),
                  ),
                  const SizedBox(height: 32),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () => widget.onNavigate('auth'),
                      style: ElevatedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 16),
                      ),
                      child: const Text('Sign In to Your Account'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildErrorView() {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Colors.blue, Colors.green],
          ),
        ),
        child: Center(
          child: Card(
            margin: const EdgeInsets.all(24),
            child: Padding(
              padding: const EdgeInsets.all(32),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(
                    Icons.error_outline,
                    size: 80,
                    color: Colors.red,
                  ),
                  const SizedBox(height: 24),
                  const Text(
                    'Invalid Link',
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    _error!,
                    textAlign: TextAlign.center,
                    style: const TextStyle(fontSize: 16),
                  ),
                  const SizedBox(height: 32),
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: () => widget.onNavigate('home'),
                      style: ElevatedButton.styleFrom(
                        padding: const EdgeInsets.symmetric(vertical: 16),
                      ),
                      child: const Text('Go to Home'),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildFormView() {
    final isVendor = _tokenData?['role'] == 'vendor';
    
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Colors.blue, Colors.green],
          ),
        ),
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              children: [
                // Back Button
                Align(
                  alignment: Alignment.centerLeft,
                  child: TextButton.icon(
                    onPressed: () => widget.onNavigate('home'),
                    icon: const Icon(Icons.arrow_back, color: Colors.white),
                    label: const Text('Back to Home', style: TextStyle(color: Colors.white)),
                  ),
                ),
                
                const SizedBox(height: 32),
                
                // Form Card
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(32),
                    child: Column(
                      children: [
                        // Header
                        Icon(
                          isVendor ? Icons.store : Icons.local_shipping,
                          size: 80,
                          color: isVendor ? Colors.blue : Colors.green,
                        ),
                        const SizedBox(height: 16),
                        
                        Text(
                          'Create Your ${isVendor ? 'Vendor' : 'Rider'} Account',
                          style: const TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.bold,
                          ),
                          textAlign: TextAlign.center,
                        ),
                        const SizedBox(height: 8),
                        
                        const Text(
                          'Your application has been approved! Set up your password to get started.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: Colors.grey),
                        ),
                        const SizedBox(height: 24),

                        // Success Info
                        Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: isVendor ? Colors.blue[50] : Colors.green[50],
                            border: Border.all(
                              color: isVendor ? Colors.blue[200]! : Colors.green[200]!,
                            ),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Column(
                            children: [
                              Row(
                                children: [
                                  Icon(
                                    Icons.check_circle,
                                    color: isVendor ? Colors.blue : Colors.green,
                                  ),
                                  const SizedBox(width: 8),
                                  Text(
                                    'Application Approved',
                                    style: TextStyle(
                                      fontWeight: FontWeight.bold,
                                      color: isVendor ? Colors.blue[900] : Colors.green[900],
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Align(
                                alignment: Alignment.centerLeft,
                                child: Text(
                                  'Email: ${_tokenData?['email']}',
                                  style: TextStyle(
                                    fontSize: 14,
                                    color: isVendor ? Colors.blue[800] : Colors.green[800],
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 24),

                        // Error Display
                        if (_error != null) ...[
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color: Colors.red[50],
                              border: Border.all(color: Colors.red[200]!),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              _error!,
                              style: TextStyle(color: Colors.red[700]),
                            ),
                          ),
                          const SizedBox(height: 16),
                        ],

                        // Form Fields
                        TextField(
                          controller: _fullNameController,
                          decoration: const InputDecoration(
                            labelText: 'Full Name',
                            border: OutlineInputBorder(),
                          ),
                        ),
                        const SizedBox(height: 16),

                        TextField(
                          controller: _passwordController,
                          decoration: InputDecoration(
                            labelText: 'Password',
                            border: const OutlineInputBorder(),
                            suffixIcon: IconButton(
                              icon: Icon(_showPassword ? Icons.visibility_off : Icons.visibility),
                              onPressed: () => setState(() => _showPassword = !_showPassword),
                            ),
                          ),
                          obscureText: !_showPassword,
                        ),
                        const SizedBox(height: 8),
                        
                        const Align(
                          alignment: Alignment.centerLeft,
                          child: Text(
                            'Must be at least 6 characters long',
                            style: TextStyle(fontSize: 12, color: Colors.grey),
                          ),
                        ),
                        const SizedBox(height: 16),

                        TextField(
                          controller: _confirmPasswordController,
                          decoration: const InputDecoration(
                            labelText: 'Confirm Password',
                            border: OutlineInputBorder(),
                          ),
                          obscureText: !_showPassword,
                        ),
                        const SizedBox(height: 24),

                        // Submit Button
                        SizedBox(
                          width: double.infinity,
                          child: ElevatedButton(
                            onPressed: _isCreating ? null : _handleCreateAccount,
                            style: ElevatedButton.styleFrom(
                              backgroundColor: isVendor ? Colors.blue : Colors.green,
                              padding: const EdgeInsets.symmetric(vertical: 16),
                            ),
                            child: _isCreating
                                ? const CircularProgressIndicator(color: Colors.white)
                                : const Text('Create Account', style: TextStyle(color: Colors.white)),
                          ),
                        ),
                        const SizedBox(height: 16),

                        // Terms
                        const Text(
                          'By creating an account, you agree to our Terms of Service and Privacy Policy',
                          style: TextStyle(fontSize: 12, color: Colors.grey),
                          textAlign: TextAlign.center,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _handleCreateAccount() async {
    // Validation
    if (_fullNameController.text.trim().isEmpty) {
      setState(() => _error = 'Full name is required');
      return;
    }

    if (_passwordController.text.length < 6) {
      setState(() => _error = 'Password must be at least 6 characters long');
      return;
    }

    if (_passwordController.text != _confirmPasswordController.text) {
      setState(() => _error = 'Passwords do not match');
      return;
    }

    setState(() {
      _isCreating = true;
      _error = null;
    });

    try {
      final result = await AccountCreationService.createApprovedAccount(
        widget.token!,
        _passwordController.text,
        _fullNameController.text.trim(),
      );

      if (result['success'] == true) {
        setState(() {
          _success = true;
          _isCreating = false;
        });
      } else {
        setState(() {
          _error = result['error'] ?? 'Failed to create account';
          _isCreating = false;
        });
      }
    } catch (err) {
      setState(() {
        _error = 'Account creation failed. Please try again.';
        _isCreating = false;
      });
    }
  }

  @override
  void dispose() {
    _fullNameController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }
}