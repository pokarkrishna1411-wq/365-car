/**
 * 365 Cars Workspace - Enterprise Admin Controller
 */

class Toast {
    static container = document.getElementById('toastContainer');
    
    static show(message, type = 'success') {
        const t = document.createElement('div');
        t.className = `toast toast-${type}`;
        
        const icon = type === 'success' ? '<i class="fa-solid fa-circle-check"></i>' : '<i class="fa-solid fa-circle-exclamation"></i>';
        t.innerHTML = `${icon} <span>${message}</span>`;
        
        this.container.appendChild(t);
        
        setTimeout(() => {
            t.classList.add('toast-fadeout');
            setTimeout(() => t.remove(), 300);
        }, 3000);
    }
}

class AdminDashboardController {
    constructor() {
        this.localLeadsKey = '365Cars_LocalLeads';
        this.leadStatusKey = '365Cars_LeadStatuses';
        this.configKey = '365Cars_Config';
        this.defaultPass = '365admin';
        
        this.leads = [];
        this.statuses = {};
        
        this.initAuth();
    }

    initAuth() {
        this.authOverlay = document.getElementById('authOverlay');
        this.appRoot = document.getElementById('appRoot');
        this.authForm = document.getElementById('authForm');
        
        if (sessionStorage.getItem('workspace_auth') === 'true') {
            this.unlockWorkspace();
        }

        this.authForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const pass = document.getElementById('authPassword').value;
            if (pass === this.defaultPass) {
                sessionStorage.setItem('workspace_auth', 'true');
                this.unlockWorkspace();
                Toast.show("Authenticated successfully.");
            } else {
                Toast.show("Invalid credentials.", "error");
            }
        });

        document.getElementById('logoutBtn').addEventListener('click', () => {
            sessionStorage.removeItem('workspace_auth');
            window.location.reload();
        });
    }

    unlockWorkspace() {
        this.authOverlay.classList.add('hidden');
        this.appRoot.classList.remove('hidden');
        
        this.initTabs();
        this.initMobileMenu();
        this.loadSettings();
        this.loadLeads();
        this.bindEvents();
    }

    // ==========================================
    // Navigation & Tabs
    // ==========================================
    initTabs() {
        this.navItems = document.querySelectorAll('.nav-item[data-target]');
        this.viewPanels = document.querySelectorAll('.view-panel');
        this.viewTitle = document.getElementById('currentViewTitle');
        
        const savedTab = localStorage.getItem('workspace_active_tab') || 'dashboard';
        this.switchTab(savedTab);
        
        this.navItems.forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                this.switchTab(item.getAttribute('data-target'));
            });
        });
    }

    switchTab(tabId) {
        this.navItems.forEach(i => i.classList.remove('active'));
        this.viewPanels.forEach(p => p.classList.remove('active'));
        
        const targetNav = document.querySelector(`.nav-item[data-target="${tabId}"]`);
        const targetView = document.getElementById(`view-${tabId}`);
        
        if (targetNav && targetView) {
            targetNav.classList.add('active');
            targetView.classList.add('active');
            
            // Extract text before any badge by getting just the first text line
            let titleText = targetNav.innerText.split('\n')[0].trim();
            this.viewTitle.innerText = titleText;
            
            localStorage.setItem('workspace_active_tab', tabId);
        }

        // Auto-close sidebar on mobile after navigation
        this.appRoot.classList.remove('sidebar-open');
    }

    initMobileMenu() {
        const toggleBtn = document.getElementById('mobileMenuBtn');
        const overlay = document.getElementById('sidebarOverlay');
        
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                this.appRoot.classList.toggle('sidebar-open');
            });
        }
        
        if (overlay) {
            overlay.addEventListener('click', () => {
                this.appRoot.classList.remove('sidebar-open');
            });
        }
    }

    // ==========================================
    // Configuration & Settings
    // ==========================================
    loadSettings() {
        // Fallback to config.js defaults if localStorage is empty
        const savedSettings = localStorage.getItem(this.configKey);
        this.appConfig = savedSettings ? JSON.parse(savedSettings) : (window.DEFAULT_CONFIG || {});
        
        // Sync DOM Values
        const simpleFields = [
            'siteTitle', 'logoUrl', 'themeAccent', 'contactPhone1', 
            'contactPhone2', 'contactPhone3', 'contactAddress1', 'contactAddress2',
            'googleSheetAppUrl', 'heroImageUrl', 'heroTitle', 'heroSubtitle'
        ];

        simpleFields.forEach(field => {
            const el = document.getElementById(`config-${field}`);
            if (el && this.appConfig[field] !== undefined) {
                el.value = this.appConfig[field];
            }
        });

        // Sync Color Picker
        const pck = document.getElementById('config-themeAccentColor');
        if (pck && this.appConfig.themeAccent) {
            pck.value = this.appConfig.themeAccent;
        }

        pck.addEventListener('input', (e) => {
            document.getElementById('config-themeAccent').value = e.target.value;
        });
        document.getElementById('config-themeAccent').addEventListener('input', (e) => {
            pck.value = e.target.value;
        });

        // Render Dynamic Lists
        this.renderServicePackages();
        this.renderDynamicList('descItemsWrapper', this.appConfig.extraDescriptions || []);
    }

    renderServicePackages() {
        const container = document.getElementById('servicePackagesContainer');
        container.innerHTML = '';
        
        let services = this.appConfig.specialServices;
        
        // Data migration fallback for older singular offer
        if (!services || services.length === 0) {
            services = [{
                title: 'Featured Service Package',
                oldPrice: this.appConfig.offerOldPrice || '',
                newPrice: this.appConfig.offerNewPrice || '2,999',
                desc: this.appConfig.offerDescription || '',
                items: (this.appConfig.offerItems && this.appConfig.offerItems.length > 0) ? this.appConfig.offerItems.join(', ') : ''
            }];
        }

        services.forEach((srv, idx) => {
            const div = document.createElement('div');
            div.className = 'service-package-block';
            div.style.marginBottom = '24px';
            div.innerHTML = `
                <div class="flex-between mb-3">
                    <h4>Package #${idx+1}</h4>
                    <button class="btn-icon text-danger del-package" title="Remove Package"><i class="fa-solid fa-trash"></i></button>
                </div>
                <div class="form-group">
                    <label>Package Title</label>
                    <input type="text" class="form-control pkg-title" value="${this.escape(srv.title)}">
                </div>
                <div class="form-group row">
                    <div class="col">
                        <label>Original Price</label>
                        <input type="text" class="form-control pkg-old placeholder-muted" value="${this.escape(srv.oldPrice)}" placeholder="e.g. ₹5,499">
                    </div>
                    <div class="col">
                        <label>Discounted Price</label>
                        <input type="text" class="form-control pkg-new placeholder-muted" value="${this.escape(srv.newPrice)}" placeholder="e.g. 2,999">
                    </div>
                </div>
                <div class="form-group">
                    <label>Description</label>
                    <textarea class="form-control pkg-desc" rows="2">${this.escape(srv.desc)}</textarea>
                </div>
                
                <div class="form-group">
                    <label>Service Inclusions (comma-separated)</label>
                    <input type="text" class="form-control pkg-items" value="${this.escape(srv.items)}" placeholder="e.g. Wash, Wax, Oil Change">
                </div>
                <hr style="margin-top:24px; border:0; border-top:1px solid var(--border-color);">
            `;
            
            div.querySelector('.del-package').addEventListener('click', () => {
                div.remove();
                this.updateKPIs(); // Optional recalculation if needed
            });
            
            container.appendChild(div);
        });
    }

    renderDynamicList(wrapperId, itemsArr) {
        const wrap = document.getElementById(wrapperId);
        wrap.innerHTML = '';
        itemsArr.forEach(txt => {
            wrap.appendChild(this.createDynamicRow(txt));
        });
    }

    createDynamicRow(value) {
        const div = document.createElement('div');
        div.className = 'dynamic-item-row';
        div.innerHTML = `
            <input type="text" class="form-control list-input" value="${this.escape(value)}">
            <button class="btn-icon text-danger dyn-remove" title="Remove"><i class="fa-solid fa-xmark"></i></button>
        `;
        div.querySelector('.dyn-remove').addEventListener('click', () => div.remove());
        return div;
    }

    saveSettings() {
        const btn = document.getElementById('globalSaveBtn');
        const origHtml = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Publishing...';
        btn.disabled = true;

        const config = {};
        const simpleFields = [
            'siteTitle', 'logoUrl', 'themeAccent', 'contactPhone1', 
            'contactPhone2', 'contactPhone3', 'contactAddress1', 'contactAddress2',
            'googleSheetAppUrl', 'heroImageUrl', 'heroTitle', 'heroSubtitle'
        ];

        simpleFields.forEach(field => {
            const el = document.getElementById(`config-${field}`);
            if (el) config[field] = el.value.trim();
        });

        // Parse Service Packages
        config.specialServices = [];
        document.querySelectorAll('.service-package-block').forEach(block => {
            config.specialServices.push({
                title: block.querySelector('.pkg-title').value.trim(),
                oldPrice: block.querySelector('.pkg-old').value.trim(),
                newPrice: block.querySelector('.pkg-new').value.trim(),
                desc: block.querySelector('.pkg-desc').value.trim(),
                items: block.querySelector('.pkg-items').value.trim()
            });
        });
                                
        // Parse Desc Items
        config.extraDescriptions = Array.from(document.querySelectorAll('#descItemsWrapper .list-input'))
                                .map(i => i.value.trim()).filter(Boolean);

        localStorage.setItem(this.configKey, JSON.stringify(config));

        setTimeout(() => {
            btn.innerHTML = origHtml;
            btn.disabled = false;
            Toast.show("Website configuration successfully published!");
        }, 500);
    }

    // ==========================================
    // Leads & KPI Logic
    // ==========================================
    async loadLeads() {
        let serverOk = false;

        // PRIMARY: Fetch from server API
        try {
            const [leadsRes, statusRes] = await Promise.all([
                fetch('/api/leads'),
                fetch('/api/statuses')
            ]);

            if (leadsRes.ok) {
                const serverLeads = await leadsRes.json();
                if (Array.isArray(serverLeads)) {
                    this.leads = serverLeads;
                    // Also cache to localStorage
                    localStorage.setItem(this.localLeadsKey, JSON.stringify(serverLeads));
                    serverOk = true;
                }
            }

            if (statusRes.ok) {
                const serverStatuses = await statusRes.json();
                if (serverStatuses && typeof serverStatuses === 'object') {
                    this.statuses = serverStatuses;
                    localStorage.setItem(this.leadStatusKey, JSON.stringify(serverStatuses));
                }
            }
        } catch (err) {
            console.warn('Server API unavailable, using localStorage fallback:', err);
        }

        // FALLBACK: Use localStorage if server was unreachable
        if (!serverOk) {
            try {
                const storedLeads = localStorage.getItem(this.localLeadsKey);
                const storedStatuses = localStorage.getItem(this.leadStatusKey);
                
                if (storedLeads) {
                    const parsed = JSON.parse(storedLeads);
                    if (Array.isArray(parsed)) {
                        this.leads = parsed;
                    }
                }

                if (storedStatuses) {
                    this.statuses = JSON.parse(storedStatuses);
                }
            } catch(e) {
                console.error('Critical Error loading leads from persistence:', e);
                Toast.show('Error loading some customer data.', 'error');
            }
        }

        // Re-sort safely
        this.leads.sort((a,b) => new Date(b.date || 0) - new Date(a.date || 0));
        this.renderLeads();
    }

    async syncStatusesToServer() {
        localStorage.setItem(this.leadStatusKey, JSON.stringify(this.statuses));
        try {
            await fetch('/api/statuses', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(this.statuses)
            });
        } catch(e) { console.warn('Could not sync statuses to server:', e); }
    }

    async syncLeadsToServer() {
        localStorage.setItem(this.localLeadsKey, JSON.stringify(this.leads));
        try {
            await fetch('/api/leads', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(this.leads)
            });
        } catch(e) { console.warn('Could not sync leads to server:', e); }
    }

    genKey(lead) {
        return `${lead.name || ''}_${lead.phone || ''}_${lead.date || ''}`;
    }

    renderLeads() {
        const tbody = document.getElementById('leadsTableBody');
        tbody.innerHTML = '';
        
        const searchQ = document.getElementById('leadSearchInput').value.toLowerCase();
        
        let filtered = this.leads;
        if (searchQ) {
            filtered = this.leads.filter(l => {
                const combined = `${l.name} ${l.phone} ${l.car}`.toLowerCase();
                return combined.includes(searchQ);
            });
        }
        
        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="empty-td">No customer responses found in local storage.</td></tr>`;
        } else {
            filtered.forEach((lead, idx) => {
                const key = this.genKey(lead);
                const rawStatus = this.statuses[key];
                let statusVal = 'pending';
                let revEarned = null;

                if (typeof rawStatus === 'string') {
                    statusVal = rawStatus;
                } else if (rawStatus && rawStatus.state) {
                    statusVal = rawStatus.state;
                    revEarned = rawStatus.revenue;
                }

                let revDisplay = revEarned ? ` +₹${revEarned}` : '';
                
                let dateStr = 'Just now';
                if (lead.date) {
                    const d = new Date(lead.date);
                    if (!isNaN(d.getTime())) {
                        dateStr = d.toLocaleString('en-IN', {
                            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                        });
                    }
                }

                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>
                        <div class="text-sm font-semibold">${dateStr}</div>
                    </td>
                    <td>
                        <div class="font-semibold">${this.escape(lead.name)}</div>
                        <div class="text-sm text-dim"><a href="tel:${this.escape(lead.phone)}" class="text-blue" style="text-decoration:none;"><i class="fa-solid fa-phone" style="font-size:0.75rem;"></i> ${this.escape(lead.phone)}</a></div>
                    </td>
                    <td><span class="badge badge-gray">${this.escape(lead.car)}</span></td>
                    <td><div class="text-sm text-dim" style="max-width:200px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${this.escape(lead.message)}">${this.escape(lead.message) || '-'}</div></td>
                    <td>
                        <select class="inline-select status-${statusVal}" title="Revenue: ₹${revEarned || 0}" data-key="${this.escape(key)}">
                            <option value="pending" ${statusVal==='pending'?'selected':''}>Pending</option>
                            <option value="complete" ${statusVal==='complete'?'selected':''}>Completed${revDisplay}</option>
                        </select>
                    </td>
                    <td>
                        <button class="btn-icon text-danger del-lead" title="Delete" data-index="${idx}"><i class="fa-solid fa-trash-can"></i></button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }

        // DOM Updates
        document.getElementById('navLeadsBadge').innerText = this.leads.length;
        document.getElementById('leadsCountText').innerText = `Showing ${filtered.length} of ${this.leads.length} leads automatically synced from local storage.`;
        
        this.updateKPIs();
    }

    updateKPIs() {
        let pending = 0, complete = 0, today = 0;
        let revTotal = 0, revMonth = 0, revWeek = 0;
        
        const now = new Date();
        const thisMonth = now.getMonth();
        const thisYear = now.getFullYear();
        const oneWeekAgo = now.getTime() - (7 * 24 * 60 * 60 * 1000);
        
        const uniqueCarsMap = new Map();

        this.leads.forEach(lead => {
            const rawStatus = this.statuses[this.genKey(lead)];
            let statusVal = 'pending';
            let jobRevenue = 0;
            
            if (typeof rawStatus === 'string') {
                statusVal = rawStatus;
                if (statusVal === 'complete') jobRevenue = 2999; // Fallback fallback
            } else if (rawStatus) {
                statusVal = rawStatus.state || 'pending';
                jobRevenue = parseInt(rawStatus.revenue) || 0;
            }

            if (statusVal === 'complete') complete++;
            else pending++;

            let d = new Date();
            if (lead.date) {
                const pd = new Date(lead.date);
                if (!isNaN(pd.getTime())) d = pd;
            }

            if (d.toDateString() === now.toDateString()) today++;
            if (lead.car) uniqueCarsMap.set(lead.car.toLowerCase().trim(), true);

            // Revenue calculation
            if (statusVal === 'complete') {
                revTotal += jobRevenue;
                if (d.getMonth() === thisMonth && d.getFullYear() === thisYear) revMonth += jobRevenue;
                if (d.getTime() >= oneWeekAgo) revWeek += jobRevenue;
            }
        });

        // Set KPIs
        const setTxt = (id, val) => { if(document.getElementById(id)) document.getElementById(id).innerText = val; };
        
        setTxt('kpiTotalRev', '₹' + revTotal.toLocaleString('en-IN'));
        setTxt('kpiMonthRev', '₹' + revMonth.toLocaleString('en-IN'));
        setTxt('kpiWeekRev', '₹' + revWeek.toLocaleString('en-IN'));
        
        setTxt('statLeadsTotal', this.leads.length);
        setTxt('statLeadsPending', pending);
        setTxt('statLeadsComplete', complete);
        setTxt('statUniqueCars', uniqueCarsMap.size);
    }

    // ==========================================
    // Event Binders
    // ==========================================
    bindEvents() {
        // Dynamic lists
        document.getElementById('addServicePackageBtn').addEventListener('click', () => {
            if(!this.appConfig.specialServices) this.appConfig.specialServices = [];
            this.appConfig.specialServices.push({ title: 'New Custom Offer', oldPrice: '', newPrice: '1,999', desc: '', items: '' });
            this.renderServicePackages();
        });
        document.getElementById('addDescRowBtn').addEventListener('click', () => {
            document.getElementById('descItemsWrapper').appendChild(this.createDynamicRow(''));
        });

        // Save
        document.getElementById('globalSaveBtn').addEventListener('click', () => this.saveSettings());

        // Search Leads
        document.getElementById('leadSearchInput').addEventListener('input', () => this.renderLeads());

        // Refresh Leads
        document.getElementById('refreshLeadsBtn').addEventListener('click', () => {
            this.loadLeads();
            Toast.show("Leads reloaded from secure local storage.", "success");
        });

        // Export Leads as CSV
        document.getElementById('exportLeadsBtn').addEventListener('click', () => {
            if (this.leads.length === 0) {
                Toast.show("No leads available to export.", "error");
                return;
            }
            
            const headers = ["Date", "Name", "Phone", "Car Model", "Message", "Status"];
            const csvRows = [headers.join(",")];
            
            this.leads.forEach(lead => {
                const rawStatus = this.statuses[this.genKey(lead)];
                let statusVal = 'pending';
                let revEarned = 0;
                
                if (typeof rawStatus === 'string') {
                    statusVal = rawStatus;
                } else if (rawStatus) {
                    statusVal = rawStatus.state || 'pending';
                    revEarned = rawStatus.revenue || 0;
                }
                
                const statusString = statusVal === 'complete' ? `Completed (₹${revEarned})` : `Pending`;

                const row = [
                    lead.date ? new Date(lead.date).toLocaleString('en-IN') : 'N/A',
                    `"${this.escape(lead.name)}"`,
                    `"${this.escape(lead.phone)}"`,
                    `"${this.escape(lead.car)}"`,
                    `"${this.escape(lead.message)}"`,
                    statusString
                ];
                csvRows.push(row.join(","));
            });
            
            const blob = new Blob([csvRows.join("\n")], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.setAttribute('href', url);
            a.setAttribute('download', '365_cars_leads.csv');
            a.click();
            window.URL.revokeObjectURL(url);
            Toast.show("CSV Exported successfully.", "success");
        });

        // Clear All Leads
        const clearBtn = document.getElementById('clearLeadsBtn');
        clearBtn.addEventListener('click', () => {
            if (clearBtn.innerText.includes('Sure?')) {
                this.leads = [];
                this.statuses = {};
                this.syncLeadsToServer();
                this.syncStatusesToServer();
                this.renderLeads();
                clearBtn.innerHTML = '<i class="fa-solid fa-trash"></i> Clear All';
                Toast.show("All database entries cleared.", "success");
            } else {
                clearBtn.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Sure?';
                setTimeout(() => {
                    clearBtn.innerHTML = '<i class="fa-solid fa-trash"></i> Clear All';
                }, 3000);
            }
        });

        // Table Delegations (Status & Delete)
        let pendingRevenueKey = null;
        let pendingRevenueTarget = null;

        document.getElementById('revenueCancelBtn').addEventListener('click', () => {
            document.getElementById('revenueOverlay').classList.add('hidden');
            if (pendingRevenueTarget) pendingRevenueTarget.value = 'pending';
            pendingRevenueKey = null;
            pendingRevenueTarget = null;
        });

        document.getElementById('revenueConfirmBtn').addEventListener('click', () => {
            const revVal = document.getElementById('revenueInput').value;
            const revenue = parseInt(revVal.replace(/,/g, '')) || 0;
            
            if (pendingRevenueKey) {
                this.statuses[pendingRevenueKey] = { state: 'complete', revenue: revenue };
                this.syncStatusesToServer();
                Toast.show(`Lead marked as complete`);
                this.renderLeads();
            }
            
            document.getElementById('revenueOverlay').classList.add('hidden');
            pendingRevenueKey = null;
            pendingRevenueTarget = null;
        });

        document.getElementById('leadsTableBody').addEventListener('change', (e) => {
            if (e.target.classList.contains('inline-select')) {
                const key = e.target.getAttribute('data-key');
                const val = e.target.value;
                
                if (val === 'complete') {
                    pendingRevenueKey = key;
                    pendingRevenueTarget = e.target;
                    document.getElementById('revenueInput').value = '2999';
                    document.getElementById('revenueOverlay').classList.remove('hidden');
                } else {
                    this.statuses[key] = { state: val, revenue: null };
                    this.syncStatusesToServer();
                    Toast.show(`Lead marked as ${val}`);
                    this.renderLeads();
                }
            }
        });

        document.getElementById('leadsTableBody').addEventListener('click', (e) => {
            const btn = e.target.closest('.del-lead');
            if (btn) {
                if(confirm("Delete this single lead definitively?")) {
                    const idx = btn.getAttribute('data-index');
                    this.leads.splice(idx, 1);
                    this.syncLeadsToServer();
                    this.renderLeads();
                    Toast.show("Lead deleted successfully.", "success");
                }
            }
        });
    }

    // Helper
    escape(str) {
        if(!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }
}

// Boot
document.addEventListener('DOMContentLoaded', () => {
    window.AdminWorkspace = new AdminDashboardController();
});
