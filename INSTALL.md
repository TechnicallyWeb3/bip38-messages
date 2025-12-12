# Installation & Setup Guide

Complete guide for installing and setting up the BIP38 Messages utility.

## Prerequisites

### Required Software

1. **Node.js** (v18 or higher)
   - Download: https://nodejs.org/
   - Verify: `node --version`

2. **npm** (comes with Node.js)
   - Verify: `npm --version`

3. **Git** (optional, for cloning)
   - Download: https://git-scm.com/
   - Verify: `git --version`

### System Requirements

- **OS:** Windows, macOS, or Linux
- **RAM:** 512MB minimum
- **Disk:** 100MB free space
- **Network:** Internet connection for installation

## Installation Steps

### Step 1: Get the Project

**Option A: Clone with Git**
```bash
git clone <repository-url>
cd bip38-messages
```

**Option B: Download ZIP**
1. Download the project ZIP file
2. Extract to desired location
3. Open terminal in project directory

### Step 2: Install Dependencies

```bash
npm install
```

This will install:
- bip38 (BIP38 encryption)
- bitcoinjs-lib (Bitcoin transactions)
- commander (CLI parsing)
- dotenv (Environment variables)
- ecpair (Key pairs)
- tiny-secp256k1 (Cryptography)
- TypeScript and types

**Expected output:**
```
added 50 packages, and audited 51 packages in 5s
```

### Step 3: Build the Project

```bash
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` folder.

**Expected output:**
```
> bip38-messages@1.0.0 build
> tsc
```

### Step 4: Verify Installation

```bash
npm run wallet:load -- --help
```

**Expected output:**
```
Usage: wallet:load [options]

Load a BIP38 encrypted wallet and display the address
...
```

## Configuration

### Environment Variables Setup

**Step 1: Copy example file**
```bash
# Windows PowerShell
Copy-Item .env.example .env

# macOS/Linux
cp .env.example .env
```

**Step 2: Edit .env file**

Open `.env` in your text editor:

```env
PRIVATE_KEY=6PnYOUR_ENCRYPTED_KEY_HERE
PASSPHRASE=your-passphrase-here
```

**Step 3: Secure the file**

```bash
# macOS/Linux - restrict permissions
chmod 600 .env

# Windows - set file as hidden (optional)
attrib +h .env
```

### Multiple Wallets Configuration

For managing multiple wallets:

```env
# Wallet A (Main)
WALLET_MAIN_KEY=6PnXXX...
WALLET_MAIN_PASS=secret1

# Wallet B (Savings)
WALLET_SAVINGS_KEY=6PnYYY...
WALLET_SAVINGS_PASS=secret2

# Wallet C (Testing)
WALLET_TEST_KEY=6PnZZZ...
WALLET_TEST_PASS=secret3
```

## Verification Tests

### Test 1: Load Wallet (CLI Arguments)

```bash
npm run wallet:load -- \
  --private-key 6PnU5voARjBBykwSddwCdcn6Euqrp2SgkSvEhRTZA7h4zH4WCHHjBshDzr \
  --passphrase "test-passphrase"
```

**Expected:** Address displayed (bc1q...)

### Test 2: Load Wallet (Environment Variables)

```bash
# Set up .env first
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE
```

**Expected:** Address displayed

### Test 3: Help Pages

```bash
npm run wallet:load -- --help
npm run wallet:transact -- --help
```

**Expected:** Help text displayed

### Test 4: Network Selection

```bash
npm run wallet:load -- \
  --private-key 6PnXXX... \
  --passphrase "test" \
  --network testnet
```

**Expected:** Testnet address (tb1q...)

## Common Installation Issues

### Issue 1: "npm: command not found"

**Cause:** Node.js/npm not installed or not in PATH

**Solution:**
1. Install Node.js from https://nodejs.org/
2. Restart terminal
3. Verify: `npm --version`

### Issue 2: "Cannot find module 'typescript'"

**Cause:** Dependencies not installed

**Solution:**
```bash
npm install
```

### Issue 3: "Permission denied"

**Cause:** Insufficient permissions

**Solution:**
```bash
# macOS/Linux
sudo npm install

# Or fix npm permissions:
mkdir ~/.npm-global
npm config set prefix '~/.npm-global'
export PATH=~/.npm-global/bin:$PATH
```

### Issue 4: "tsc: command not found"

**Cause:** TypeScript not installed

**Solution:**
```bash
npm install
npm run build
```

### Issue 5: Build errors

**Cause:** TypeScript compilation errors

**Solution:**
```bash
# Clean and rebuild
rm -rf dist node_modules
npm install
npm run build
```

## Platform-Specific Setup

### Windows

**PowerShell Execution Policy:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**Long Path Support:**
```powershell
# Run as Administrator
New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
```

### macOS

**Install Xcode Command Line Tools:**
```bash
xcode-select --install
```

**Homebrew (optional):**
```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
brew install node
```

### Linux

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install nodejs npm
```

**Fedora:**
```bash
sudo dnf install nodejs npm
```

**Arch:**
```bash
sudo pacman -S nodejs npm
```

## Development Setup

### For Development Work

**Step 1: Install dev dependencies**
```bash
npm install --include=dev
```

**Step 2: Use tsx for development**
```bash
npx tsx src/cli/wallet-load.ts --help
```

**Step 3: Watch mode (optional)**
```bash
# Install nodemon
npm install -g nodemon

# Watch and rebuild
nodemon --watch src --ext ts --exec "npm run build"
```

### IDE Setup

**VS Code:**
1. Install "TypeScript" extension
2. Install "ESLint" extension
3. Open project folder
4. TypeScript will auto-detect tsconfig.json

**WebStorm/IntelliJ:**
1. Open project
2. Right-click `tsconfig.json` → "Set as TypeScript Config"
3. Enable TypeScript service

## Testing the Installation

### Complete Test Workflow

**1. Install and build:**
```bash
npm install
npm run build
```

**2. Set up test environment:**
```bash
# Create test .env
cat > .env << 'EOF'
PRIVATE_KEY=6PnU5voARjBBykwSddwCdcn6Euqrp2SgkSvEhRTZA7h4zH4WCHHjBshDzr
PASSPHRASE=test-passphrase
EOF
```

**3. Load wallet:**
```bash
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE
```

**4. Test transaction creation:**
```bash
npm run wallet:transact -- \
  --to bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh \
  --message "Installation test" \
  --env-vars PRIVATE_KEY,PASSPHRASE
```

**5. Verify output:**
- ✅ No errors
- ✅ Address displayed
- ✅ Transaction hex generated

## Updating

### Update Dependencies

```bash
npm update
npm run build
```

### Check for Outdated Packages

```bash
npm outdated
```

### Update Specific Package

```bash
npm install package-name@latest
npm run build
```

## Uninstallation

### Remove Project

```bash
# Delete project folder
rm -rf bip38-messages

# Or on Windows
rmdir /s bip38-messages
```

### Clean npm Cache (optional)

```bash
npm cache clean --force
```

## Security Checklist

After installation, verify:

- [ ] `.env` file is in `.gitignore`
- [ ] `.env` file has restricted permissions (600 on Unix)
- [ ] No private keys in command history
- [ ] Dependencies are from official npm registry
- [ ] Project built successfully
- [ ] Help commands work
- [ ] Test wallet loads correctly

## Next Steps

After successful installation:

1. ✅ Read `QUICKSTART.md` for quick start
2. ✅ Review `USAGE.md` for detailed usage
3. ✅ Check `HELP.md` for command reference
4. ✅ Test on Bitcoin testnet first
5. ✅ Start with small amounts on mainnet

## Support

### Getting Help

**Check Documentation:**
- `README.md` - Overview
- `QUICKSTART.md` - Quick start
- `USAGE.md` - Usage guide
- `HELP.md` - Command reference

**Verify Installation:**
```bash
node --version    # Should be v18+
npm --version     # Should be 9+
npm list          # Show installed packages
```

**Test Commands:**
```bash
npm run wallet:load -- --help
npm run wallet:transact -- --help
```

### Troubleshooting Commands

```bash
# Check Node.js version
node --version

# Check npm version
npm --version

# List installed packages
npm list

# Verify build output
ls -la dist/

# Check for errors
npm run build 2>&1 | tee build.log

# Clean install
rm -rf node_modules package-lock.json
npm install
npm run build
```

## Additional Resources

- **Node.js Docs:** https://nodejs.org/docs/
- **npm Docs:** https://docs.npmjs.com/
- **TypeScript Docs:** https://www.typescriptlang.org/docs/
- **Bitcoin Testnet Faucet:** https://testnet-faucet.mempool.co/

## Installation Complete!

Your BIP38 Messages utility is now installed and ready to use.

**Quick test:**
```bash
npm run wallet:load -- --help
```

**Start using:**
```bash
npm run wallet:load -- --env-vars PRIVATE_KEY,PASSPHRASE
```

Happy Bitcoin transactions! 🚀

