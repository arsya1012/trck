// MoneyTrack Application
class MoneyTrack {
    constructor() {
        this.currentUser = null;
        this.transactions = [];
        this.accounts = [
            { id: 'cash', name: 'Cash', balance: 0 },
            { id: 'bank', name: 'Bank', balance: 0 },
            { id: 'gopay', name: 'Gopay', balance: 0 }
        ];
        this.categories = {
            income: ['gaji', 'bisnis', 'investasi', 'hadiah', 'lainnya'],
            expense: ['makanan', 'transportasi', 'belanja', 'hiburan', 'tagihan', 'lainnya']
        };
        
        this.init();
    }
    
    init() {
        // Check authentication
        this.checkAuth();
        
        // Initialize UI
        this.initUI();
        
        // Load data
        this.loadData();
    }
    
    checkAuth() {
        const user = localStorage.getItem('currentUser');
        if (!user && !window.location.pathname.includes('auth.html')) {
            window.location.href = 'auth.html';
            return;
        }
        
        if (user) {
            this.currentUser = JSON.parse(user);
            
            // Redirect to dashboard if on auth page
            if (window.location.pathname.includes('auth.html')) {
                window.location.href = 'index.html';
            }
        }
    }
    
    initUI() {
        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                document.body.classList.toggle('dark');
                localStorage.setItem('darkMode', document.body.classList.contains('dark'));
            });
            
            // Check saved theme preference
            if (localStorage.getItem('darkMode') === 'true') {
                document.body.classList.add('dark');
            }
        }
        
        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                localStorage.removeItem('currentUser');
                window.location.href = 'auth.html';
            });
        }
        
        // Transaction form
        const transactionForm = document.getElementById('transactionForm');
        if (transactionForm) {
            transactionForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.addTransaction();
            });
        }
        
        // Modal open/close
        const addTransactionBtn = document.getElementById('addTransactionBtn');
        const modal = document.getElementById('transactionModal');
        
        if (addTransactionBtn && modal) {
            addTransactionBtn.addEventListener('click', () => {
                modal.classList.add('active');
            });
            
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        }
    }
    
    loadData() {
        if (!this.currentUser) return;
        
        // Load transactions
        const savedTransactions = localStorage.getItem(`transactions_${this.currentUser.id}`);
        if (savedTransactions) {
            this.transactions = JSON.parse(savedTransactions);
        }
        
        // Load accounts
        const savedAccounts = localStorage.getItem(`accounts_${this.currentUser.id}`);
        if (savedAccounts) {
            this.accounts = JSON.parse(savedAccounts);
        }
        
        // Update UI
        this.updateDashboard();
        this.renderTransactionHistory();
    }
    
    addTransaction() {
        const type = document.getElementById('transactionType').value;
        const amount = parseFloat(document.getElementById('transactionAmount').value);
        const category = document.getElementById('transactionCategory').value;
        const account = document.getElementById('transactionAccount').value;
        const note = document.getElementById('transactionNote').value;
        
        if (!amount || isNaN(amount)) {
            this.showNotification('Masukkan jumlah yang valid', 'error');
            return;
        }
        
        const transaction = {
            id: Date.now().toString(),
            date: new Date().toISOString(),
            type,
            amount,
            category,
            account,
            note
        };
        
        this.transactions.unshift(transaction);
        
        // Update account balance
        const accountIndex = this.accounts.findIndex(acc => acc.id === account);
        if (accountIndex !== -1) {
            if (type === 'income') {
                this.accounts[accountIndex].balance += amount;
            } else {
                this.accounts[accountIndex].balance -= amount;
            }
        }
        
        // Save data
        localStorage.setItem(`transactions_${this.currentUser.id}`, JSON.stringify(this.transactions));
        localStorage.setItem(`accounts_${this.currentUser.id}`, JSON.stringify(this.accounts));
        
        // Update UI
        this.updateDashboard();
        this.renderTransactionHistory();
        
        // Close modal
        document.getElementById('transactionModal').classList.remove('active');
        document.getElementById('transactionForm').reset();
        
        this.showNotification('Transaksi berhasil ditambahkan', 'success');
    }
    
    updateDashboard() {
        const totalBalance = this.accounts.reduce((sum, acc) => sum + acc.balance, 0);
        const monthlyIncome = this.getMonthlyTotal('income');
        const monthlyExpense = this.getMonthlyTotal('expense');
        
        if (document.getElementById('totalBalance')) {
            document.getElementById('totalBalance').textContent = this.formatCurrency(totalBalance);
        }
        
        if (document.getElementById('totalIncome')) {
            document.getElementById('totalIncome').textContent = this.formatCurrency(monthlyIncome);
        }
        
        if (document.getElementById('totalExpense')) {
            document.getElementById('totalExpense').textContent = this.formatCurrency(monthlyExpense);
        }
        
        this.renderFinanceChart();
    }
    
    getMonthlyTotal(type) {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        return this.transactions
            .filter(trans => trans.type === type && 
                   new Date(trans.date).getMonth() === currentMonth &&
                   new Date(trans.date).getFullYear() === currentYear)
            .reduce((sum, trans) => sum + trans.amount, 0);
    }
    
    renderTransactionHistory() {
        const container = document.getElementById('transactionHistory');
        if (!container) return;
        
        if (this.transactions.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-receipt"></i>
                    <p>Belum ada transaksi</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        this.transactions.slice(0, 10).forEach(trans => {
            html += `
                <div class="transaction-item">
                    <div class="transaction-info">
                        <div class="transaction-category">${this.formatCategory(trans.category)}</div>
                        <div class="transaction-note">${trans.note || ''}</div>
                        <small>${this.formatDate(trans.date)} • ${this.formatAccount(trans.account)}</small>
                    </div>
                    <div class="transaction-amount ${trans.type === 'income' ? 'text-income' : 'text-expense'}">
                        ${trans.type === 'income' ? '+' : '-'}${this.formatCurrency(trans.amount)}
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }
    
    renderFinanceChart() {
        const ctx = document.getElementById('financeChart');
        if (!ctx) return;
        
        // Prepare data for last 6 months
        const now = new Date();
        const months = [];
        const incomeData = [];
        const expenseData = [];
        
        for (let i = 5; i >= 0; i--) {
            const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthName = monthDate.toLocaleString('id-ID', { month: 'short' });
            months.push(monthName);
            
            const monthIncome = this.transactions
                .filter(trans => trans.type === 'income' && 
                       new Date(trans.date).getMonth() === monthDate.getMonth() &&
                       new Date(trans.date).getFullYear() === monthDate.getFullYear())
                .reduce((sum, trans) => sum + trans.amount, 0);
            
            const monthExpense = this.transactions
                .filter(trans => trans.type === 'expense' && 
                       new Date(trans.date).getMonth() === monthDate.getMonth() &&
                       new Date(trans.date).getFullYear() === monthDate.getFullYear())
                .reduce((sum, trans) => sum + trans.amount, 0);
            
            incomeData.push(monthIncome);
            expenseData.push(monthExpense);
        }
        
        // Destroy previous chart if exists
        if (ctx.chart) {
            ctx.chart.destroy();
        }
        
        // Create new chart
        ctx.chart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: months,
                datasets: [
                    {
                        label: 'Pemasukan',
                        data: incomeData,
                        backgroundColor: '#4cc9f0',
                        borderRadius: 4
                    },
                    {
                        label: 'Pengeluaran',
                        data: expenseData,
                        backgroundColor: '#f72585',
                        borderRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'top',
                    },
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => 'Rp' + value.toLocaleString('id-ID')
                        }
                    }
                }
            }
        });
    }
    
    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                notification.remove();
            }, 300);
        }, 3000);
    }
    
    // Formatting helpers
    formatCurrency(amount) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount).replace('Rp', '');
    }
    
    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    }
    
    formatCategory(category) {
        const categoryNames = {
            gaji: 'Gaji',
            bisnis: 'Bisnis',
            investasi: 'Investasi',
            hadiah: 'Hadiah',
            makanan: 'Makanan',
            transportasi: 'Transportasi',
            belanja: 'Belanja',
            hiburan: 'Hiburan',
            tagihan: 'Tagihan',
            lainnya: 'Lainnya'
        };
        return categoryNames[category] || category;
    }
    
    formatAccount(account) {
        const accountNames = {
            cash: 'Cash',
            bank: 'Bank',
            gopay: 'Gopay'
        };
        return accountNames[account] || account;
    }
    
    // Google Sign-in handler
    handleGoogleSignIn(response) {
        const userProfile = response.credential;
        const userData = {
            id: userProfile.sub,
            name: userProfile.name,
            email: userProfile.email,
            picture: userProfile.picture
        };
        
        // Save user data
        localStorage.setItem('currentUser', JSON.stringify(userData));
        
        // Initialize accounts for new users
        const savedAccounts = localStorage.getItem(`accounts_${userData.id}`);
        if (!savedAccounts) {
            localStorage.setItem(`accounts_${userData.id}`, JSON.stringify(this.accounts));
        }
        
        // Redirect to dashboard
        window.location.href = 'index.html';
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('auth.html')) {
        // Expose Google sign-in handler to global scope
        window.handleGoogleSignIn = (response) => {
            const app = new MoneyTrack();
            app.handleGoogleSignIn(response);
        };
    } else {
        const app = new MoneyTrack();
    }
});
