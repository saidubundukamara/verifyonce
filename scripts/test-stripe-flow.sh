#!/bin/bash

# VerifyOnce - Stripe Verification Flow Testing Script
# This script helps you test the Stripe-hosted verification flow

set -e

echo "🚀 VerifyOnce - Stripe Verification Flow Test"
echo "============================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Step 1: Check prerequisites
echo -e "${BLUE}Step 1: Checking prerequisites...${NC}"
echo ""

# Check Node.js
if command -v node &> /dev/null; then
    NODE_VERSION=$(node -v)
    echo -e "${GREEN}✓${NC} Node.js installed: $NODE_VERSION"
else
    echo -e "${RED}✗${NC} Node.js not found. Please install Node.js 18+"
    exit 1
fi

# Check npm
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm -v)
    echo -e "${GREEN}✓${NC} npm installed: $NPM_VERSION"
else
    echo -e "${RED}✗${NC} npm not found"
    exit 1
fi

# Check if .env exists
if [ -f .env ]; then
    echo -e "${GREEN}✓${NC} .env file found"
else
    echo -e "${RED}✗${NC} .env file not found. Please create one from .env.example"
    exit 1
fi

# Check Stripe keys
if grep -q "^STRIPE_SECRET_KEY=sk_" .env; then
    echo -e "${GREEN}✓${NC} Stripe secret key configured"
else
    echo -e "${YELLOW}⚠${NC} Stripe secret key not configured or using placeholder"
    echo "   Get your test key from: https://dashboard.stripe.com/test/apikeys"
fi

# Check Stripe CLI
if command -v stripe &> /dev/null; then
    STRIPE_VERSION=$(stripe --version)
    echo -e "${GREEN}✓${NC} Stripe CLI installed: $STRIPE_VERSION"
else
    echo -e "${YELLOW}⚠${NC} Stripe CLI not installed"
    echo "   Install with: brew install stripe/stripe-cli/stripe"
    echo "   (Required for webhook testing)"
fi

echo ""

# Step 2: Install dependencies
echo -e "${BLUE}Step 2: Installing dependencies...${NC}"
npm install
echo -e "${GREEN}✓${NC} Dependencies installed"
echo ""

# Step 3: Setup database
echo -e "${BLUE}Step 3: Setting up database...${NC}"
echo "Generating Prisma client..."
npx prisma generate
echo -e "${GREEN}✓${NC} Prisma client generated"
echo ""

# Ask if they want to run migrations
echo -e "${YELLOW}Do you want to run database migrations? (y/n)${NC}"
read -r RUN_MIGRATIONS

if [ "$RUN_MIGRATIONS" = "y" ]; then
    echo "Running migrations..."
    npx prisma migrate dev
    echo -e "${GREEN}✓${NC} Migrations complete"
else
    echo "Skipping migrations"
fi
echo ""

# Step 4: Instructions for Stripe CLI
if ! command -v stripe &> /dev/null; then
    echo -e "${BLUE}Step 4: Stripe CLI Setup (Required for webhook testing)${NC}"
    echo ""
    echo "To test webhooks locally, you need the Stripe CLI:"
    echo ""
    echo "1. Install Stripe CLI:"
    echo "   ${GREEN}brew install stripe/stripe-cli/stripe${NC}"
    echo ""
    echo "2. Login to Stripe:"
    echo "   ${GREEN}stripe login${NC}"
    echo ""
    echo "3. In a separate terminal, forward webhooks:"
    echo "   ${GREEN}stripe listen --forward-to localhost:3000/api/webhooks/stripe${NC}"
    echo ""
    echo "4. Copy the webhook signing secret (whsec_...) to your .env file"
    echo ""
    echo -e "${YELLOW}After setting up Stripe CLI, run this script again.${NC}"
    echo ""
    exit 0
fi

# Step 5: Stripe CLI login check
echo -e "${BLUE}Step 4: Checking Stripe CLI authentication...${NC}"
if stripe config --list &> /dev/null; then
    echo -e "${GREEN}✓${NC} Stripe CLI authenticated"
else
    echo -e "${YELLOW}⚠${NC} Stripe CLI not authenticated"
    echo "Run: ${GREEN}stripe login${NC}"
    exit 1
fi
echo ""

# Step 6: Ready to test
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✓ All prerequisites met!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo -e "${BLUE}Next steps:${NC}"
echo ""
echo "1. ${YELLOW}Start webhook forwarding${NC} (in a new terminal):"
echo "   ${GREEN}stripe listen --forward-to localhost:3000/api/webhooks/stripe${NC}"
echo ""
echo "2. ${YELLOW}Copy the webhook secret${NC} from the output above and update your .env:"
echo "   STRIPE_WEBHOOK_SECRET=whsec_..."
echo ""
echo "3. ${YELLOW}Start the development server${NC} (in another terminal):"
echo "   ${GREEN}npm run dev${NC}"
echo ""
echo "4. ${YELLOW}Open your browser${NC} and test the flow:"
echo "   ${GREEN}http://localhost:3000/verification/start${NC}"
echo ""
echo "5. ${YELLOW}Monitor the webhook terminal${NC} for events"
echo ""
echo ""
echo -e "${BLUE}Testing Tips:${NC}"
echo "• Use Stripe test mode (keys starting with sk_test_)"
echo "• Test ID number: ${GREEN}000000000${NC}"
echo "• All test documents are accepted automatically"
echo "• Check Prisma Studio for database records: ${GREEN}npx prisma studio${NC}"
echo ""
echo -e "${BLUE}Documentation:${NC}"
echo "• Full testing guide: ${GREEN}docs/testing-guide-stripe-flow.md${NC}"
echo "• Implementation details: ${GREEN}docs/stripe-hosted-implementation.md${NC}"
echo ""
echo "Happy testing! 🎉"
echo ""
