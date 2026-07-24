#!/bin/bash

# AceMind AI Deployment Script
# This script handles the complete deployment process

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_NAME="acemind-ai"
DOCKER_COMPOSE_FILE="docker-compose.prod.yml"
BACKUP_DIR="./backups"
LOG_FILE="./logs/deploy.log"

# Functions
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a $LOG_FILE
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a $LOG_FILE
    exit 1
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1" | tee -a $LOG_FILE
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a $LOG_FILE
}

# Create necessary directories
create_directories() {
    log "Creating necessary directories..."
    mkdir -p logs uploads backups deployment/ssl
    success "Directories created"
}

# Check prerequisites
check_prerequisites() {
    log "Checking prerequisites..."
    
    # Check if Docker is installed
    if ! command -v docker &> /dev/null; then
        error "Docker is not installed. Please install Docker first."
    fi
    
    # Check if Docker Compose is installed
    if ! command -v docker-compose &> /dev/null; then
        error "Docker Compose is not installed. Please install Docker Compose first."
    fi
    
    # Check if .env file exists
    if [ ! -f .env ]; then
        error ".env file not found. Please create it with required environment variables."
    fi
    
    success "Prerequisites check passed"
}

# Load environment variables
load_env() {
    log "Loading environment variables..."
    if [ -f .env ]; then
        export $(cat .env | grep -v '^#' | xargs)
        success "Environment variables loaded"
    else
        error ".env file not found"
    fi
}

# Database migration
run_migrations() {
    log "Running database migrations..."
    
    # Check if database is accessible
    if ! docker-compose -f $DOCKER_COMPOSE_FILE exec backend npm run migrate; then
        warning "Migration failed, but continuing deployment..."
    else
        success "Database migrations completed"
    fi
}

# Build and deploy
deploy() {
    log "Starting deployment..."
    
    # Pull latest images
    log "Pulling latest images..."
    docker-compose -f $DOCKER_COMPOSE_FILE pull
    
    # Build services
    log "Building services..."
    docker-compose -f $DOCKER_COMPOSE_FILE build --no-cache
    
    # Stop existing services
    log "Stopping existing services..."
    docker-compose -f $DOCKER_COMPOSE_FILE down
    
    # Start services
    log "Starting services..."
    docker-compose -f $DOCKER_COMPOSE_FILE up -d
    
    # Wait for services to be ready
    log "Waiting for services to be ready..."
    sleep 30
    
    # Health check
    health_check
    
    success "Deployment completed successfully!"
}

# Health check
health_check() {
    log "Performing health checks..."
    
    # Check backend health
    if curl -f http://localhost:5001/health > /dev/null 2>&1; then
        success "Backend is healthy"
    else
        error "Backend health check failed"
    fi
    
    # Check frontend
    if curl -f http://localhost:3000 > /dev/null 2>&1; then
        success "Frontend is healthy"
    else
        error "Frontend health check failed"
    fi
    
    # Check Redis
    if docker-compose -f $DOCKER_COMPOSE_FILE exec redis redis-cli ping > /dev/null 2>&1; then
        success "Redis is healthy"
    else
        warning "Redis health check failed"
    fi
}

# Backup database
backup_database() {
    log "Creating database backup..."
    
    BACKUP_FILE="$BACKUP_DIR/db_backup_$(date +%Y%m%d_%H%M%S).sql"
    
    if [ ! -z "$DATABASE_URL" ]; then
        pg_dump "$DATABASE_URL" > "$BACKUP_FILE"
        success "Database backup created: $BACKUP_FILE"
    else
        warning "DATABASE_URL not set, skipping database backup"
    fi
}

# Rollback function
rollback() {
    log "Rolling back deployment..."
    
    # Stop current services
    docker-compose -f $DOCKER_COMPOSE_FILE down
    
    # Start previous version (if available)
    if [ -f "docker-compose.backup.yml" ]; then
        docker-compose -f docker-compose.backup.yml up -d
        success "Rollback completed"
    else
        error "No backup configuration found for rollback"
    fi
}

# SSL certificate setup
setup_ssl() {
    log "Setting up SSL certificates..."
    
    if [ ! -f "deployment/ssl/cert.pem" ] || [ ! -f "deployment/ssl/key.pem" ]; then
        warning "SSL certificates not found. Please add cert.pem and key.pem to deployment/ssl/"
        warning "For development, you can generate self-signed certificates:"
        warning "openssl req -x509 -newkey rsa:4096 -keyout deployment/ssl/key.pem -out deployment/ssl/cert.pem -days 365 -nodes"
    else
        success "SSL certificates found"
    fi
}

# Monitoring setup
setup_monitoring() {
    log "Setting up monitoring..."
    
    # Create Prometheus config if not exists
    if [ ! -f "deployment/prometheus.yml" ]; then
        cat > deployment/prometheus.yml << EOF
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'acemind-backend'
    static_configs:
      - targets: ['backend:5001']
  
  - job_name: 'acemind-frontend'
    static_configs:
      - targets: ['frontend:3000']
  
  - job_name: 'redis'
    static_configs:
      - targets: ['redis:6379']
EOF
        success "Prometheus configuration created"
    fi
}

# Cleanup old images and containers
cleanup() {
    log "Cleaning up old Docker images and containers..."
    
    # Remove unused images
    docker image prune -f
    
    # Remove unused containers
    docker container prune -f
    
    # Remove unused volumes
    docker volume prune -f
    
    success "Cleanup completed"
}

# Main deployment process
main() {
    log "Starting AceMind AI deployment process..."
    
    # Parse command line arguments
    case "${1:-deploy}" in
        "deploy")
            create_directories
            check_prerequisites
            load_env
            setup_ssl
            setup_monitoring
            backup_database
            deploy
            cleanup
            ;;
        "rollback")
            rollback
            ;;
        "health")
            health_check
            ;;
        "backup")
            backup_database
            ;;
        "cleanup")
            cleanup
            ;;
        *)
            echo "Usage: $0 {deploy|rollback|health|backup|cleanup}"
            echo "  deploy   - Full deployment process (default)"
            echo "  rollback - Rollback to previous version"
            echo "  health   - Run health checks"
            echo "  backup   - Create database backup"
            echo "  cleanup  - Clean up Docker resources"
            exit 1
            ;;
    esac
    
    success "Process completed successfully!"
}

# Run main function
main "$@"