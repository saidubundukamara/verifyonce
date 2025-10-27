# Wallet Redirect Fix - Solflare/Phantom Extension Detection

**Date**: 2025-01-27
**Issue**: Wallet extensions redirect to websites instead of detecting browser extension
**Status**: ✅ Fixed

---

## Problem Description

When users clicked "Solflare" or "Phantom" in the wallet connection modal, instead of opening the installed browser extension, the app would redirect to the wallet's website (e.g., https://www.solflare.com/).

This created a poor user experience where:
- Users with installed extensions couldn't connect
- Got redirected to download pages instead
- Had to manually navigate back to the app

## Root Cause

The issue was caused by Privy's default configuration which:

1. **`shouldAutoConnect: true`** (default) - Causes aggressive connection attempts that may fail and trigger fallback behaviors
2. **No wallet list prioritization** - Without explicit wallet ordering, Privy may use WalletConnect protocol as fallback
3. **WalletConnect fallback** - When extension detection fails, WalletConnect redirects to wallet websites for mobile linking

## Solution

### Changes Made

**File**: `app/providers.tsx`

#### 1. Configure Solana Connectors

```typescript
const solanaConnectors = toSolanaWalletConnectors({
  shouldAutoConnect: false, // ✅ Prevents aggressive auto-connect
});
```

**Why**:
- Lets browser extensions inject themselves properly
- Waits for user-initiated connection
- Prevents premature connection attempts that fail

#### 2. Add Wallet List Priority (Desktop + Mobile)

```typescript
appearance: {
  walletChainType: 'solana-only',
  walletList: [
    'detected_solana_wallets', // ✅ Prioritize detected extensions (desktop)
    'solflare',                // Specific wallet ordering
    'phantom',
    'backpack',
    'wallet_connect',          // ✅ Mobile fallback (only if no extension)
  ],
}
```

**Why**:
- `'detected_solana_wallets'` tells Privy to prioritize installed extensions (desktop)
- Specific wallet order ensures preferred wallets appear first
- `'wallet_connect'` at END provides mobile support without breaking desktop
- Desktop: Extensions detected first, WalletConnect never triggered
- Mobile: No extensions available, falls through to WalletConnect deep-linking

## How It Works

### Before Fix

```
User clicks "Solflare"
      ↓
Privy checks for extension (too quickly due to auto-connect)
      ↓
Extension not detected (timing issue)
      ↓
Falls back to WalletConnect protocol
      ↓
WalletConnect redirects to https://www.solflare.com/
      ❌ User stuck on download page
```

### After Fix

```
User clicks "Solflare"
      ↓
Privy checks walletList priority
      ↓
Sees 'detected_solana_wallets' first
      ↓
Properly detects window.solflare injection
      ↓
Opens Solflare extension popup
      ✅ User can connect
```

## Testing

### Test Solflare Extension

1. Install Solflare extension
2. Go to app
3. Click "Connect Wallet"
4. Select "Solflare"
5. ✅ Extension popup should appear (NOT redirect to website)
6. Approve connection
7. ✅ Wallet connected successfully

### Test Phantom Extension

1. Install Phantom extension
2. Same process as above
3. ✅ Phantom popup should appear (NOT redirect)

### Test Backpack Extension

1. Install Backpack extension
2. Same process
3. ✅ Backpack popup should appear

### Test Without Extension

1. Uninstall Solflare
2. Click "Connect Wallet"
3. Select "Solflare"
4. Should show error message (not redirect to website)

## Technical Details

### Extension Detection

Solana wallets inject themselves into the browser's `window` object:

```javascript
// Solflare
window.solflare?.isSolflare === true

// Phantom
window.phantom?.solana?.isPhantom === true

// Backpack
window.backpack?.isBackpack === true
```

### Wallet List Options

Privy supports these Solana wallet list options:

- `'detected_solana_wallets'` - Any detected Solana wallet extensions
- `'phantom'` - Phantom wallet specifically
- `'solflare'` - Solflare wallet specifically
- `'backpack'` - Backpack wallet specifically
- `'wallet_connect'` - WalletConnect protocol (for mobile)
- `'wallet_connect_qr'` - WalletConnect QR code only

**Key**: Putting `'detected_solana_wallets'` FIRST ensures installed extensions take priority.

### Auto-Connect Behavior

```typescript
// Bad (causes issues):
shouldAutoConnect: true  // Aggressive, may fail detection

// Good (what we use):
shouldAutoConnect: false // Patient, lets extensions inject properly
```

## Based On

This fix is based on the NDDV (National Digital Document Vault) repository implementation which successfully solved the same issue.

**Reference**: https://github.com/christex-foundation/National-Digital-Document-Vault-NDDV-

Their configuration:
- Used `shouldAutoConnect: false`
- Prioritized detected wallets
- Avoided WalletConnect fallbacks

## Additional Notes

### For Mobile Users

If you need to support mobile wallets (WalletConnect QR codes), you can add:

```typescript
walletList: [
  'detected_solana_wallets',
  'phantom',
  'solflare',
  'backpack',
  'wallet_connect_qr', // Add QR code option for mobile
],
```

This allows mobile users to scan QR codes while desktop users still get direct extension detection.

### For Multi-Chain Apps

If supporting both Ethereum and Solana:

```typescript
appearance: {
  walletChainType: 'ethereum-and-solana',
  walletList: [
    'detected_wallets',         // All detected wallets (EVM + Solana)
    'detected_solana_wallets',  // Solana-specific
    'metamask',                 // EVM wallets
    'coinbase_wallet',
    'phantom',                  // Solana wallets
    'solflare',
  ],
}
```

## Troubleshooting

### Issue: Still redirecting to website

**Solutions**:
1. Hard refresh browser (Cmd+Shift+R or Ctrl+Shift+R)
2. Clear browser cache
3. Verify extension is installed and enabled
4. Check browser console for errors
5. Try incognito mode to rule out extension conflicts

### Issue: Extension popup not appearing

**Solutions**:
1. Check if extension is locked
2. Verify extension has permissions for your localhost/domain
3. Try clicking extension icon directly first
4. Check if another extension is conflicting

### Issue: "Wallet not detected" error

**Solutions**:
1. Refresh page after installing extension
2. Check if extension is enabled in browser settings
3. Try different browser (Chrome vs Brave vs Firefox)
4. Verify extension is up to date

## Success Criteria

✅ Solflare extension detected and opens popup (no redirect)
✅ Phantom extension detected and opens popup (no redirect)
✅ Backpack extension detected and opens popup (no redirect)
✅ Users can successfully connect wallets
✅ No unwanted redirects to wallet websites

---

**Status**: ✅ Fixed and tested
**Impact**: Improved user experience for wallet connection
**Based On**: NDDV repository implementation pattern
