#!/bin/bash

# AceMind AI Setup Script
set -e

echo "🚀 Setting up AceMind AI Platform..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
check_node() {
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js 18+ and try again."
        exit 1
    fi
    
    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        print_error "Node.js version 18+ is required. Current version: $(node -v)"
        exit 1
    fi
    
    print_success "Node.js $(node -v) is installed"
}

# Check if Docker is installed
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_warning "Docker is not installed. Docker is optional but recommended for development."
    else
        print_success "Docker $(docker --version | cut -d' ' -f3 | cut -d',' -f1) is installed"
    fi
}

# Install dependencies
install_dependencies() {
    print_status "Installing root dependencies..."
    npm install
    
    print_status "Installing backend dependencies..."
    cd backend && npm install && cd ..
    
    print_status "Installing frontend dependencies..."
    cd frontend && npm install && cd ..
    
    print_success "All dependencies installed successfully"
}

# Setup environment files
setup_env() {
    print_status "Setting up environment files..."
    
    # Backend .env
    if [ ! -f "backend/.env" ]; then
        cp backend/.env backend/.env.local
        print_success "Backend environment file created at backend/.env.local"
        print_warning "Please update the environment variables in backend/.env.local"
    else
        print_success "Backend environment file already exists"
    fi
    
    # Frontend .env.local
    if [ ! -f "frontend/.env.local" ]; then
        cat > frontend/.env.local << EOF
NEXT_PUBLIC_API_URL=http://localhost:5000
EOF
        print_success "Frontend environment file created at frontend/.env.local"
    else
        print_success "Frontend environment file already exists"
    fi
}

# Database setup
setup_database() {
    print_status "Setting up database..."
    
    # Check if DATABASE_URL is set
    if grep -q "DATABASE_URL=" backend/.env 2>/dev/null; then
        print_status "Running database migrations..."
        cd backend && npm run migrate && cd ..
        
        print_status "Seeding database with initial data..."
        cd backend && npm run seed && cd ..
        
        print_success "Database setup completed"
    else
        print_warning "DATABASE_URL not found in backend/.env"
        print_warning "Please set up your PostgreSQL database and update the DATABASE_URL"
    fi
}

# Create necessary directories
create_directories() {
    print_status "Creating necessary directories..."
    
    mkdir -p logs
    mkdir -p uploads
    mkdir -p temp
    
    print_success "Directories created"
}

# Setup Git hooks (optional)
setup_git_hooks() {
    if [ -d ".git" ]; then
        print_status "Setting up Git hooks..."
        
        cat > .git/hooks/pre-commit << 'EOF'
#!/bin/bash
echo "Running pre-commit checks..."

# Run linting
npm run lint --prefix frontend
if [ $? -ne 0 ]; then
    echo "Frontend linting failed. Please fix the issues and try again."
    exit 1
fi

echo "Pre-commit checks passed!"
EOF
        
        chmod +x .git/hooks/pre-commit
        print_success "Git hooks setup completed"
    fi
}

# Main setup function
main() {
    echo "=================================================="
    echo "🎓 AceMind AI Platform Setup"
    echo "=================================================="
    
    check_node
    check_docker
    install_dependencies
    setup_env
    create_directories
    setup_database
    setup_git_hooks
    
    echo ""
    echo "=================================================="
    print_success "Setup completed successfully! 🎉"
    echo "=================================================="
    echo ""
    echo "📋 Next steps:"
    echo "1. Update environment variables in backend/.env"
    echo "2. Ensure PostgreSQL database is running"
    echo "3. Start the development servers:"
    echo "   npm run dev"
    echo ""
    echo "🌐 Access the application:"
    echo "   Frontend: http://localhost:3000"
    echo "   Backend API: http://localhost:5000"
    echo ""
    echo "📚 Demo accounts:"
    echo "   Admin: admin@acemind.ai / admin123"
    echo "   Institute: institute@demo.com / institute123"
    echo "   Student: student@demo.com / student123"
    echo ""
    echo "📖 For more information, check the README.md file"
    echo "=================================================="
}

# Run main function
main