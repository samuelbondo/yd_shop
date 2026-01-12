module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Prevent direct supabase.channel usage outside useRealtime.ts',
      category: 'Possible Errors',
      recommended: true,
    },
    fixable: null,
    schema: [],
    messages: {
      noDirectChannel: 'Direct supabase.channel() usage is forbidden. Use feature hooks from src/realtime/hooks.ts instead.',
      noDirectSubscribe: 'Direct realtime subscription is forbidden. Use the centralized useRealtime hook.',
    },
  },

  create(context) {
    const filename = context.getFilename();
    const isAuthoritativeHook = filename.endsWith('src/hooks/useRealtime.ts') || 
                               filename.endsWith('src\\hooks\\useRealtime.ts');

    // Allow direct usage only in the authoritative hook
    if (isAuthoritativeHook) {
      return {};
    }

    return {
      // Block supabase.channel()
      CallExpression(node) {
        if (
          node.callee.type === 'MemberExpression' &&
          node.callee.object &&
          node.callee.object.name === 'supabase' &&
          node.callee.property &&
          node.callee.property.name === 'channel'
        ) {
          context.report({
            node,
            messageId: 'noDirectChannel',
          });
        }
      },

      // Block .on('postgres_changes')
      'CallExpression:exit'(node) {
        if (
          node.callee &&
          node.callee.type === 'MemberExpression' &&
          node.callee.property &&
          node.callee.property.name === 'on' &&
          node.arguments &&
          node.arguments.length > 0 &&
          node.arguments[0] &&
          node.arguments[0].type === 'Literal' &&
          node.arguments[0].value === 'postgres_changes'
        ) {
          context.report({
            node,
            messageId: 'noDirectSubscribe',
          });
        }
      },
    };
  },
};