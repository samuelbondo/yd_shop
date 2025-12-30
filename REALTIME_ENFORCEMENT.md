# Realtime Architecture Enforcement

## ESLint Rule: `custom/no-direct-realtime`

**Purpose**: Prevent direct `supabase.channel()` usage outside the authoritative hook to maintain single source of truth.

### Rule Details

This rule blocks:
- `supabase.channel()` calls outside `src/hooks/useRealtime.ts`
- Direct `.on('postgres_changes')` subscriptions
- Any realtime subscription that bypasses the centralized architecture

### ❌ Rejected Patterns

```typescript
// FORBIDDEN: Direct channel usage in components
const MyComponent = () => {
  useEffect(() => {
    const channel = supabase.channel('orders')
    channel.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, 
      (payload) => console.log(payload)
    )
    channel.subscribe()
  }, [])
}

// FORBIDDEN: Direct subscription in services
export class OrderService {
  static subscribeToOrders() {
    return supabase.channel('orders').on('postgres_changes', ...)
  }
}
```

### ✅ Approved Patterns

```typescript
// APPROVED: Using feature hooks
const MyComponent = () => {
  useOrdersRealtime<Order>(
    (order) => setOrders(prev => [order, ...prev]),
    (order) => setOrders(prev => prev.map(o => o.id === order.id ? order : o)),
    user?.id ? `user_id=eq.${user.id}` : undefined
  )
}

// APPROVED: Creating new feature hooks that wrap useRealtime
export function useCustomRealtime<T>(onUpdate: (item: T) => void) {
  useRealtime<T>({
    table: 'my_table',
    onUpdate,
    enabled: true
  })
}
```

### Exception

Only `src/hooks/useRealtime.ts` is allowed to call `supabase.channel()` directly as it is the authoritative hook.

### Build Integration

The rule runs on every build and will **fail the build** if violations are found:

```bash
npm run build
# ❌ Error: Direct supabase.channel() usage is forbidden. Use feature hooks from src/realtime/hooks.ts instead.
```

### Manual Check

```bash
npm run lint
# Checks for realtime violations
```

## Architecture Guarantee

**Non-negotiable**: If `supabase.channel()` appears outside `useRealtime.ts`, the build fails.

**Mantra**: One hook. One source of truth. Centralized config. Never subscribe blindly.