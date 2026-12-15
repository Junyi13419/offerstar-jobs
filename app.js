// ===== SHENJI·OfferStar 招聘网站前端逻辑 =====

let allJobs = [];
let filteredJobs = [];
let currentPage = 1;
const PAGE_SIZE = 20;

// ===== 初始化 =====
function init() {
    allJobs = (typeof JOBS_DATA !== 'undefined') ? JOBS_DATA : [];

    // 统计
    const total = allJobs.length;
    document.getElementById('statTotal').textContent = total.toLocaleString();
    document.getElementById('footerTotal').textContent = total.toLocaleString();

    // 今日更新数（基于 updateTime 判断是否为今天）
    const today = new Date().toISOString().slice(0, 10);
    const todayCount = allJobs.filter(j => {
        const t = formatTime(j.updateTime);
        return t === today;
    }).length;
    document.getElementById('statToday').textContent = todayCount.toLocaleString();

    // 收集筛选选项
    const cities = new Set();
    const industries = new Set();
    allJobs.forEach(j => {
        if (j.workLocation) cities.add(j.workLocation);
        (j.locations || []).forEach(l => { if (l) cities.add(l); });
        if (j.industry) industries.add(j.industry);
    });

    fillSelect('filterCity', cities);
    fillSelect('filterIndustry', industries);

    // 绑定搜索/重置按钮
    document.querySelector('.btn-search').addEventListener('click', applyFilters);
    document.querySelector('.btn-reset').addEventListener('click', resetFilters);

    // 回车触发搜索
    document.querySelectorAll('.filter-field input').forEach(input => {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') applyFilters();
        });
    });

    // 投递按钮事件委托（表格重渲染后依然生效）
    document.getElementById('jobTableBody').addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-deliver');
        if (!btn) return;

        const href = btn.getAttribute('href');
        if (href && href !== '#') {
            showToast('已为你打开投递页面，请完成后续申请流程');
        } else {
            e.preventDefault();
            showToast('该岗位暂无投递链接，可尝试筛选其他条件查看同类岗位');
        }

        // 按钮点击反馈：短暂切换为「已投递」状态
        btn.classList.add('delivered');
        const oldText = btn.textContent;
        btn.textContent = '已投递 ✓';
        setTimeout(() => {
            btn.classList.remove('delivered');
            btn.textContent = oldText;
        }, 1600);
    });

    // 导航菜单点击反馈
    initNav();

    // 初始渲染（按更新时间降序）
    filterAndRender();
}

// ===== 导航菜单交互（结构与原站 offerstar.cn 一致） =====
function initNav() {
    const menu = document.querySelector('.nav-menu');
    if (!menu) return;
    menu.addEventListener('click', (e) => {
        const item = e.target.closest('.nav-menu a');
        if (!item) return;

        const name = item.textContent.trim();

        // 外部链接（定价/使用教程/个人中心/简历制作/网申助手）：
        // 与原站一致，在新标签页打开真实地址，点击时给轻提示，不改激活态
        if (item.target === '_blank') {
            showToast(`正在打开「${name}」页面，请在新标签页查看`);
            return;
        }

        const action = item.getAttribute('data-nav');

        // 站内页面跳转（首页/校招汇总/联系我们/定价/教程/简历/网申）：直接放行，不做 preventDefault
        if (action === 'contact' || action === 'page' || action === 'home') {
            showToast(`正在打开「${name}」页面`);
            return;
        }
        // 当前页：给出反馈，不再无反应
        if (action === 'current') {
            e.preventDefault();
            showToast(`当前已在「${name}」页面`);
            return;
        }

        // 站内项（首页/2027校招信息汇总）：平滑滚动 + 切换激活态
        e.preventDefault();
        menu.querySelectorAll('a').forEach(a => a.classList.remove('nav-active'));
        item.classList.add('nav-active');

        if (action === 'top') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
            showToast('已回到首页顶部');
        } else if (action === 'list') {
            document.querySelector('.list-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
            showToast('已定位到岗位汇总列表');
        }
    });
}

// ===== 轻提示 Toast =====
function showToast(msg) {
    let wrap = document.querySelector('.toast-wrap');
    if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'toast-wrap';
        document.body.appendChild(wrap);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = msg;
    wrap.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('out');
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// ===== 搜索结果提示条 =====
function showResultHint() {
    const hint = document.getElementById('resultHint');
    if (!hint) return;

    if (filteredJobs.length === 0) {
        hint.className = 'result-hint hint-empty';
        hint.innerHTML = '<span>✦ 未找到匹配岗位，试试调整筛选条件或更换关键词</span>';
    } else {
        hint.className = 'result-hint';
        hint.innerHTML =
            `<span class="hint-count">✦ 找到 <b>${filteredJobs.length.toLocaleString()}</b> 条匹配岗位</span>` +
            `<span class="hint-sub">已按更新时间由新到旧排序</span>`;
    }
}

function fillSelect(id, values) {
    const sel = document.getElementById(id);
    const sorted = Array.from(values).sort((a, b) => a.localeCompare(b, 'zh'));
    sorted.forEach(v => {
        const opt = document.createElement('option');
        opt.value = v;
        opt.textContent = v;
        sel.appendChild(opt);
    });
}

// ===== 筛选 =====
function applyFilters() {
    currentPage = 1;
    filterAndRender();
    showToast('筛选完成，已为你更新岗位列表');
}

function resetFilters() {
    document.querySelectorAll('.filter-field input').forEach(input => {
        input.value = '';
    });
    document.querySelectorAll('.filter-field select').forEach(select => {
        select.value = '';
    });
    currentPage = 1;
    filterAndRender();
    showToast('已重置全部筛选条件');
}

function getFilters() {
    return {
        company: document.getElementById('filterCompany').value.trim().toLowerCase(),
        batch: document.getElementById('filterBatch').value,
        industry: document.getElementById('filterIndustry').value,
        city: document.getElementById('filterCity').value,
        position: document.getElementById('filterPosition').value.trim().toLowerCase(),
        channel: document.getElementById('filterChannel').value,
    };
}

function filterAndRender() {
    const f = getFilters();

    filteredJobs = allJobs.filter(job => {
        // 公司名称筛选
        if (f.company && (job.company || '').toLowerCase().indexOf(f.company) === -1) return false;
        // 批次筛选
        if (f.batch && job.batch !== f.batch) return false;
        // 行业筛选
        if (f.industry && job.industry !== f.industry) return false;
        // 工作地点筛选
        if (f.city) {
            const locations = job.locations || (job.workLocation ? [job.workLocation] : []);
            if (!locations.includes(f.city)) return false;
        }
        // 求职岗位筛选
        if (f.position) {
            const pos = (job.positions || '').toLowerCase();
            if (pos.indexOf(f.position) === -1) return false;
        }
        // 招聘类型筛选
        if (f.channel && job.channel !== f.channel) return false;
        return true;
    });

    // 按 updateTime 降序
    filteredJobs.sort((a, b) => {
        const ta = parseInt(a.updateTime) || 0;
        const tb = parseInt(b.updateTime) || 0;
        return tb - ta;
    });

    renderTable();
    renderPagination();
    showResultHint();
}

// ===== 渲染表格 =====
function renderTable() {
    const tbody = document.getElementById('jobTableBody');
    const emptyRow = document.getElementById('emptyRow');

    if (filteredJobs.length === 0) {
        tbody.innerHTML = '';
        emptyRow.style.display = 'block';
        return;
    }
    emptyRow.style.display = 'none';

    const start = (currentPage - 1) * PAGE_SIZE;
    const end = Math.min(start + PAGE_SIZE, filteredJobs.length);
    const pageJobs = filteredJobs.slice(start, end);

    tbody.innerHTML = pageJobs.map((j, idx) => {
        // 工作地点（多个用 +N 表示额外数量）
        let locationHtml = '';
        const locations = j.locations && j.locations.length ? j.locations : (j.workLocation ? [j.workLocation] : []);
        if (locations.length <= 3) {
            locationHtml = locations.map(l => `<span class="location-tag">${esc(l)}</span>`).join('');
        } else {
            locationHtml = locations.slice(0, 2).map(l => `<span class="location-tag">${esc(l)}</span>`).join('')
                + `<span class="location-tag">+${locations.length - 2}</span>`;
        }

        // 行业标签
        let industryHtml = '';
        if (j.industry) {
            industryHtml = `<span class="industry-tag">${esc(j.industry)}</span>`;
        }

        // 招聘类型
        const typeClass = j.channel ? `type-${j.channel}` : 'type-unknown';
        const typeText = j.channel || '—';

        // 投递链接
        const deliverUrl = j.referralMethod || '#';
        const deliverTarget = j.referralMethod ? '_blank' : '#';

        // 批次
        const batchText = j.batch || '—';

        // 更新时间
        const timeText = formatTime(j.updateTime);

        return `
        <tr>
            <td class="td-company">${esc(j.company || '—')}</td>
            <td class="td-title">${esc(j.title)}</td>
            <td class="td-batch"><span class="batch-tag">${esc(batchText)}</span></td>
            <td class="td-time">${timeText}</td>
            <td class="td-positions">${esc(j.positions || '—')}</td>
            <td class="td-location">${locationHtml || '—'}</td>
            <td class="td-industry">${industryHtml || '—'}</td>
            <td class="td-type"><span class="type-tag ${typeClass}">${esc(typeText)}</span></td>
            <td class="td-deadline">尽快投递</td>
            <td class="td-action"><a class="btn-deliver" href="${esc(deliverUrl)}" target="${deliverTarget}">投递</a></td>
        </tr>`;
    }).join('');
}

// ===== 渲染分页 =====
function renderPagination() {
    const el = document.getElementById('pagination');
    const totalPages = Math.ceil(filteredJobs.length / PAGE_SIZE);

    if (totalPages <= 1) {
        el.innerHTML = filteredJobs.length > 0
            ? `<span class="page-info">共 ${filteredJobs.length.toLocaleString()} 条，第 1 页，共 1 页</span>`
            : '';
        return;
    }

    let html = '';
    html += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="goToPage(${currentPage - 1})">‹</button>`;

    const pages = getPageRange(currentPage, totalPages);
    pages.forEach(p => {
        if (p === '...') {
            html += `<span class="page-ellipsis">…</span>`;
        } else {
            html += `<button class="page-btn ${p === currentPage ? 'active' : ''}" onclick="goToPage(${p})">${p}</button>`;
        }
    });

    html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="goToPage(${currentPage + 1})">›</button>`;
    html += `<span class="page-info">共 ${filteredJobs.length.toLocaleString()} 条，第 ${currentPage} 页，共 ${totalPages} 页</span>`;

    el.innerHTML = html;
}

function getPageRange(current, total) {
    const pages = [];
    const half = 3;

    if (current <= half + 1) {
        for (let i = 1; i <= Math.min(total, half * 2 + 1); i++) pages.push(i);
    } else if (current >= total - half) {
        for (let i = Math.max(1, total - half * 2); i <= total; i++) pages.push(i);
    } else {
        pages.push(1);
        pages.push('...');
        for (let i = current - half; i <= current + half; i++) pages.push(i);
        pages.push('...');
        pages.push(total);
    }
    return pages;
}

function goToPage(p) {
    const totalPages = Math.ceil(filteredJobs.length / PAGE_SIZE);
    if (p < 1 || p > totalPages) return;
    currentPage = p;
    renderTable();
    renderPagination();
    document.querySelector('.list-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ===== 工具函数 =====
function esc(str) {
    if (str == null) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function formatTime(ts) {
    if (!ts) return '—';
    const t = parseInt(ts);
    if (isNaN(t) || t <= 0) return '—';
    const d = new Date(t < 1e12 ? t * 1000 : t);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

// 启动
document.addEventListener('DOMContentLoaded', init);
