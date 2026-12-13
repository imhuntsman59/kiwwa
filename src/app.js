function toggle_sidebar() {
    const sidebar = document.getElementById("sidebar");
    sidebar.classList.toggle("collapsed");
}
function checkMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (window.innerWidth <= 768) {
        sidebar.classList.add('collapsed');
    } else {
        sidebar.classList.remove('collapsed');
    }
}

function toggle_theme() {
    const themeBtn = document.getElementById('themeButton');
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        
    if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
        if (themeBtn) themeBtn.textContent = '☀';
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        if (themeBtn) themeBtn.textContent = '☾';
    }
}

// function toggle_servers() {
//     const dialog = document.getElementById('serversDialog');
//     if (dialog) dialog.showModal();
// }
function toggle_info() {
    const dialog = document.getElementById('infoDialog');
    if (dialog) dialog.showModal();
}
function close_dialogs() {
    document.querySelectorAll('.modalDialog[open]').forEach(d => d.close());
}

function sync_servers() {
    localStorage.setItem(STORAGE_SERVERS, JSON.stringify(servers));
    render_servers_list();
    render_server_select();
}
function render_servers_list() {
    const list = document.getElementById('serversList');
    if (!list) return;
    if (servers.length === 0) {
        list.innerHTML = '<p style="color: var(--textMuted); font-size: 14px; margin: 0;">no servers found</p>';
        return;
    }
    list.innerHTML = servers.map(srv => `
        <div class="serverItem">
            <div>
                <strong>${srv.name}</strong>
                <div class="serverUrl">${srv.url}</div>
            </div>
            <button square type="button" onclick="delete_server('${srv.id}')" title="delete">🗑</button>
        </div>
    `).join('');
}
function render_server_select() {
    const select = document.getElementById('serverSelect');
    if (!select) return;
    const currentVal = select.value;
    if (servers.length > 0) {
        select.innerHTML = servers.map(srv => 
        `<option value="${srv.id}">${srv.name}</option>`
        ).join('');
    } else {
        select.innerHTML = `<option value="nothing">no servers found</option>`;
    }
    if (servers.some(s => s.id === currentVal)) {
        select.value = currentVal;
    }
}
function save_server(event) {
    event.preventDefault();
    const name = document.getElementById('srvName').value.trim();
    const url = document.getElementById('srvUrl').value.trim().replace(/\/+$/, '');
    const key = document.getElementById('srvKey').value.trim();
    const paramsRaw = document.getElementById('srvParams').value.trim();
    if (paramsRaw) {
        try {
            JSON.parse(paramsRaw);
        } catch (e) {
            alert('JSON error!');
            return;
        }
    }
    const newServer = {id: 'srv_' + Date.now(),name,url,key,params: paramsRaw || '{}'};
    servers.push(newServer);
    sync_servers();
    const select = document.getElementById('serverSelect');
    if (select) select.value = newServer.id;
    load_models();
    event.target.reset();
}
function delete_server(id) {
    servers = servers.filter(s => s.id !== id);
    sync_servers();
}
async function load_models() {
    const serverSelect = document.getElementById('serverSelect');
    const modelSelect = document.getElementById('modelSelect');
    if (!serverSelect || !modelSelect) return;
    let serverId = serverSelect.value;
    if (!serverId && servers.length > 0) {
        serverId = servers[0].id;
        serverSelect.value = serverId;
    }
    const server = servers.find(s => s.id === serverId);
    if (!server) {
        modelSelect.innerHTML = '<option value="nothing">no models found</option>';
        return;
    }
    localStorage.setItem(STORAGE_ACTIVE_SERVER, serverId);
    modelSelect.innerHTML = '<option value="nothing">loading models...</option>';
    modelSelect.disabled = true;
    try {
        const headers = { 'Content-Type': 'application/json' };
        if (server.key) {
            headers['Authorization'] = `Bearer ${server.key}`;
        }
        const response = await fetch(`${server.url}/models`);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        const rawList = Array.isArray(data.data) ? data.data : (Array.isArray(data) ? data : []);
        const modelsList = rawList.filter(m => !m.model_type || m.model_type === 'chat');
        if (modelsList.length === 0) {
            modelSelect.innerHTML = '<option value="nothing">no models found</option>';
            return;
        }
        modelsList.sort((a, b) => a.id.localeCompare(b.id));
        modelSelect.innerHTML = modelsList.map(m => 
            `<option value="${m.id}">${m.id}</option>`
        ).join('');
        const savedModel = localStorage.getItem(STORAGE_ACTIVE_MODEL);
        if (savedModel && modelsList.some(m => m.id === savedModel)) {
            modelSelect.value = savedModel;
        } else {
            localStorage.setItem(STORAGE_ACTIVE_MODEL, modelSelect.value);
        }

    } catch (error) {
        modelSelect.innerHTML = `<option value="">error: ${error.message}</option>`;
    } finally {
        modelSelect.disabled = false;
    }
}

function sync_chats() {
    localStorage.setItem(STORAGE_CHATS, JSON.stringify(chats));
    localStorage.setItem(STORAGE_ACTIVE_CHAT, activeChatId || '');
    render_chat_list();
}

function new_chat() {
    const newChat = {
        id: 'chat_' + Date.now(),
        title: 'new chat ' + (chats.length + 1),
        messages: []
    };
    chats.unshift(newChat); 
    activeChatId = newChat.id;
    sync_chats();
    render_messages();
}
function select_chat(id) {
    activeChatId = id;
    sync_chats();
    render_messages();
}
function start_rename_chat(event, id) {
    event.stopPropagation();
    const chat = chats.find(c => c.id === id);
    if (!chat) return;
    const itemEl = event.target.closest('.chatItem');
    const titleEl = itemEl.querySelector('.chatTitle');
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'chatRenameInput';
    input.value = chat.title;
    titleEl.replaceWith(input);
    input.focus();
    input.select();
    const finishRename = () => {
        const newTitle = input.value.trim();
        if (newTitle) {
            chat.title = newTitle;
        }
        sync_chats();
    };
    input.addEventListener('blur', finishRename);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            input.blur();
        } else if (e.key === 'Escape') {
            sync_chats(); 
        }
    });
    input.addEventListener('click', (e) => e.stopPropagation());
}
function delete_chat(event, id) {
    event.stopPropagation();
    chats = chats.filter(c => c.id !== id);
    if (activeChatId === id) {
        activeChatId = chats.length > 0 ? chats[0].id : null;
    }
    sync_chats();
    render_messages();
}
function render_chat_list() {
    const list = document.getElementById('chatList');
    if (!list) return;
    const query = document.getElementById('chatSearch')?.value.trim().toLowerCase() || '';
    const filtered = query
        ? chats.filter(chat =>
            chat.title.toLowerCase().includes(query) ||
            chat.messages.some(m => typeof m.content === 'string' && m.content.toLowerCase().includes(query))
          )
        : chats;
    if (filtered.length === 0) {
        list.innerHTML = '<p style="color: var(textMuted); font-size: 14px; margin: 0;">no chats found</p>';
        return;
    }
    list.innerHTML = filtered.map(chat => `
        <div class="chatItem ${chat.id === activeChatId ? 'active' : ''}" onclick="select_chat('${chat.id}')">
            <span class="chatTitle">${chat.title}</span>
            <div class="chatActions">
                <button type="button" onclick="start_rename_chat(event, '${chat.id}')" title="rename">✎</button>
                <button type="button" class="deleteBtn" onclick="delete_chat(event, '${chat.id}')" title="delete">🗑</button>
            </div>
        </div>
    `).join('');
}
function copy_message(index, btn) {
    const chat = chats.find(c => c.id === activeChatId);
    const text = chat?.messages[index]?.content;
    if (!text) return;
    navigator.clipboard.writeText(text);
    if (btn) {
        const prev = btn.textContent;
        btn.textContent = '✓';
        setTimeout(() => btn.textContent = prev, 1500);
    }
}
async function regenerate_last() {
    if (abortCtrl) return;
    const chat = chats.find(c => c.id === activeChatId);
    if (!chat || chat.messages.length < 2) return;
    if (chat.messages.at(-1).role === 'assistant') {
        chat.messages.pop();
    }
    const lastUser = chat.messages.pop();
    if (!lastUser || lastUser.role !== 'user') return;
    const input = document.getElementById('chatInput');
    input.value = lastUser.content;
    sync_chats();
    await send_message();
}
function render_messages() {
    const box = document.getElementById('messages');
    if (!box) return;
    const chat = chats.find(c => c.id === activeChatId);
    if (!chat || chat.messages.length === 0) {
        box.innerHTML = `
            <div class="emptyState">
                <strong>welcome!</strong>
                <span>send a prompt or attach a file to begin</span>
            </div>
        `;
        return;
    }
    
    box.innerHTML = '';
    if (!chat) return;
        box.innerHTML = chat.messages.map((m, index) => {
        if (m.role === 'user') {
            const editBtn = !abortCtrl 
                ? `<button type="button" class="editMsgBtn" onclick="start_edit_message(${index})" title="edit">✎</button>` : '';
            return `
                <div class="msgGroup user" id="msg-${index}">
                    <div class="message user">${m.content}</div>
                    ${editBtn}
                </div>`;
        }
        const safeMath = m.content.replace(/\\([\[\]\(\)])/g, '\\\\$1');
        const isLast = index === chat.messages.length - 1;
        const actions = !abortCtrl ? `
           <div class="msgActions">
                <button type="button" onclick="copy_message(${index}, this)" title="copy">❐</button>
                ${isLast ? `<button type="button" onclick="regenerate_last()" title="regenerate">↻</button>` : ''}
            </div>` : '';
        return `
            <div class="msgGroup assistant">
                <div class="message assistant">${DOMPurify.sanitize(marked.parse(safeMath))}</div>
                ${actions}
            </div>`;
    }).join('');
    if (window.renderMathInElement) {
        renderMathInElement(box, {
            delimiters: [
                { left: '$$', right: '$$', display: true },
                { left: '$', right: '$', display: false },
                { left: '\\[', right: '\\]', display: true },
                { left: '\\(', right: '\\)', display: false }
            ],
            throwOnError: false
        });
    }
    box.querySelectorAll('pre').forEach(pre => {
        pre.style.position = 'relative';
        const btn = document.createElement('button');
        btn.className = 'copyCodeBtn';
        btn.textContent = '🗐';
        btn.onclick = () => {
            navigator.clipboard.writeText(pre.querySelector('code')?.innerText || pre.innerText);
            btn.textContent = '✓';
            setTimeout(() => btn.textContent = '🗐', 1500);
        };
        pre.appendChild(btn);
    });
    box.scrollTop = box.scrollHeight;
}

async function send_message() {
    if (abortCtrl) {
        abortCtrl.abort();
        return;
    }
    const input = document.getElementById('chatInput');
    const sendBtn = document.getElementById('sendBtn');
    const text = input.value.trim();
    const server = servers.find(s => s.id === document.getElementById('serverSelect')?.value);
    const model = document.getElementById('modelSelect')?.value;
    if ((!text && !attachedFiles.length) || !server || !model || model === 'nothing') return;
    if (!activeChatId) new_chat();
    const chat = chats.find(c => c.id === activeChatId);
    // if (!chat.messages.length) chat.title = text.slice(0, 28);
    if (!chat.messages.length) chat.title = (text || attachedFiles[0].name).slice(0, 28);
    const display = [attachedFiles.map(f => `[${f.name}]`).join(' '), text].filter(Boolean).join('\n');
    const textFiles = attachedFiles.filter(f => !f.isImg).map(f => `file "${f.name}":\n\`\`\`\n${f.content}\n\`\`\``).join('\n\n');
    const prompt = [textFiles, text].filter(Boolean).join('\n\n');
    const images = attachedFiles.filter(f => f.isImg).map(f => ({ type: 'image_url', image_url: { url: f.content } }));
    const apiContent = images.length ? [{ type: 'text', text: prompt || 'image' }, ...images] : prompt;
    chat.messages.push({ role: 'user', content: display, apiContent }, { role: 'assistant', content: '...' });
    input.value = '';
    input.style.height = 'auto';
    abortCtrl = new AbortController();
    if (sendBtn) { sendBtn.textContent = '■'; sendBtn.classList.add('generating'); }
    attachedFiles = [];
    render_attachments();
    sync_chats();
    render_messages();
 try {
        const sysPrompt = localStorage.getItem('systemPrompt')?.trim();
        const apiMessages = chat.messages.slice(0, -1).map(m => ({ role: m.role, content: m.apiContent || m.content }));
        if (sysPrompt) apiMessages.unshift({ role: 'system', content: sysPrompt });
        const res = await fetch(`${server.url}/chat/completions`, {
            method: 'POST',
            signal: abortCtrl.signal,
            headers: { 'Content-Type': 'application/json', ...(server.key && { Authorization: `Bearer ${server.key}` }) },
            body: JSON.stringify({
                ...JSON.parse(server.params || '{}'),
                model,
                stream: true,
                messages: apiMessages
            })
        });
        // const data = await res.json();
        // chat.messages.at(-1).content = data.choices?.[0]?.message?.content || 'empty answer';
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        // chat.messages.at(-1).content = '';
        while (true) {
            const { done, value } = await reader.read();
            if (done || abortCtrl?.signal.aborted) break;
            for (const line of decoder.decode(value, { stream: true }).split('\n')) {
                if (line.startsWith('data: ') && line !== 'data: [DONE]') {
                    try {
                        const chunk = JSON.parse(line.slice(6)).choices?.[0]?.delta?.content || '';
                        if (chunk) {
                            if (chat.messages.at(-1).content === '...') chat.messages.at(-1).content = '';
                            chat.messages.at(-1).content += chunk;
                            render_messages();
                        }
                    } catch {}
                }
        }
        }
    } catch (e) {
        if (e.name === 'AbortError') {
            // if (chat.messages.at(-1).content === "") chat.messages.at(-1).content = 'Stopped.';
        } else {
            chat.messages.at(-1).content = `error: ${e.message}`;
        }
    } finally {
        abortCtrl = null;
        if (sendBtn) { sendBtn.textContent = '➤'; sendBtn.classList.remove('generating'); }
        if (chat.messages.at(-1).content === '...') chat.messages.at(-1).content = '*Generation cancelled*';
        sync_chats();
        render_messages();
    }
}



function handle_files(event) {
    const files = Array.from(event.target.files);
    files.forEach(file => {
        const reader = new FileReader();
        const isImage = file.type.startsWith('image/');
        reader.onload = () => {
            attachedFiles.push({
                name: file.name,
                type: isImage ? 'image' : 'text',
                content: reader.result
            });
            render_attachments();
        };
        isImage ? reader.readAsDataURL(file) : reader.readAsText(file);
    });
    event.target.value = ''; 
}

function render_attachments() {
    const bar = document.getElementById('attachmentsBar');
    if (!bar) return;

    bar.innerHTML = attachedFiles.map((f, i) => `
        <div class="fileChip" title="${f.name}">
            ${f.isImg ? `<img src="${f.content}" alt="">` : '🗎'}
            <span>${f.name}</span>
            <button type="button" onclick="attachedFiles.splice(${i},1);render_attachments()">✕</button>
        </div>
    `).join('');
}
function scroll_to_bottom() {
    const box = document.getElementById('messages');
    if (box) box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
}
function update_scroll_btn() {
    const box = document.getElementById('messages');
    const btn = document.getElementById('scrollBottomBtn');
    if (!box || !btn) return;
    const isScrolledUp = box.scrollHeight - box.scrollTop - box.clientHeight > 150;
    btn.classList.toggle('visible', isScrolledUp);
}
document.getElementById('messages')?.addEventListener('scroll', update_scroll_btn);
function remove_attachment(index) {
    attachedFiles.splice(index, 1);
    render_attachments();
}
function toggle_menu() {
    document.getElementById('menuDialog').showModal();
}
function open_subdialog(dialogId) {
    close_dialogs();
    if (dialogId === 'instructionsDialog') {
        const sp = document.getElementById('systemPrompt');
        if (sp) sp.value = localStorage.getItem('systemPrompt') || '';
    }
    document.getElementById(dialogId).showModal();
}
function back_to_settings() {
    close_dialogs();
    toggle_menu();
}
function export_backup() {
    const data = JSON.stringify({chats, servers, systemPrompt: localStorage.getItem('systemPrompt') || '',
         date: new Date().toISOString()}, null, 2);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    a.download = `ai-chat-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
}
function import_backup(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        try {
            const data = JSON.parse(reader.result);
            if (Array.isArray(data.servers)) servers = data.servers;
            if (Array.isArray(data.chats)) chats = data.chats;
            if (typeof data.systemPrompt === 'string') localStorage.setItem('systemPrompt', data.systemPrompt);
            activeChatId = chats[0]?.id || null;
            sync_servers();
            sync_chats();
            render_messages();
            close_dialogs();
        } catch {
            alert('Invalid JSON backup file');
        }
    };
    reader.readAsText(file);
    event.target.value = '';
}

function ask_confirm(message) {
    document.getElementById('confirmText').textContent = message;
    document.getElementById('confirmDialog').showModal();
    return new Promise(resolve => {
        confirmResolver = resolve;
    });
}
function resolve_confirm(result) {
    document.getElementById('confirmDialog').close();
    if (confirmResolver) {
        confirmResolver(result);
        confirmResolver = null;
    }
}

async function reset_all() {
    if (!await ask_confirm('Delete all chats, servers, and settings? This cannot be undone.')) return;
    localStorage.clear();
    location.reload();
}

function start_edit_message(index) {
    if (abortCtrl) return;
    const chat = chats.find(c => c.id === activeChatId);
    const msg = chat?.messages[index];
    const el = document.getElementById(`msg-${index}`);
    if (!msg || !el) return;
    el.innerHTML = `
        <div class="editBox">
            <textarea id="editInput-${index}" rows="2">${msg.content}</textarea>
            <div class="editBoxActions">
                <button square type="button" class="secondaryBtn" onclick="render_messages()" title="cancel">✕</button>
                <button square type="button" class="primaryBtn" onclick="save_edit_message(${index})" title="save & send">✓</button>
            </div>
        </div>
    `;
    const ta = document.getElementById(`editInput-${index}`);
    if (ta) {
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
        ta.onkeydown = (e) => {
            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save_edit_message(index); }
            if (e.key === 'Escape') render_messages();
        };
    }
}
async function save_edit_message(index) {
    const chat = chats.find(c => c.id === activeChatId);
    const newText = document.getElementById(`editInput-${index}`)?.value.trim();
    if (!chat || !newText) return;
    chat.messages = chat.messages.slice(0, index);
    if (index === 0) chat.title = newText.slice(0, 28);
    const input = document.getElementById('chatInput');
    input.value = newText;
    sync_chats();
    await send_message();
}

// INIT
const STORAGE_SERVERS = 'ai_chat_servers';
const STORAGE_ACTIVE_SERVER = 'ai_chat_active_server';
const STORAGE_ACTIVE_MODEL = 'ai_chat_active_model';
const STORAGE_CHATS = 'ai_chat_list';
const STORAGE_ACTIVE_CHAT = 'ai_active_chat_id';
const savedTheme = localStorage.getItem('theme');


let servers = JSON.parse(localStorage.getItem(STORAGE_SERVERS)) || [];
let chats = JSON.parse(localStorage.getItem(STORAGE_CHATS)) || [];
let activeChatId = localStorage.getItem(STORAGE_ACTIVE_CHAT) || null;
let attachedFiles = []; 
let confirmResolver = null;
let abortCtrl = null;

const attach_file = () => document.getElementById('fileInput').click();

if (savedTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    if (themeBtn) themeBtn.textContent = '☾';
}
document.addEventListener('click', (e) => {
    if (e.target.tagName === 'DIALOG') {
        e.target.close();
    }
});
document.getElementById('chatSearch')?.addEventListener('input', render_chat_list);
document.addEventListener('DOMContentLoaded', () => {
    const serverSelect = document.getElementById('serverSelect');
    const modelSelect = document.getElementById('modelSelect');
    const savedServerId = localStorage.getItem(STORAGE_ACTIVE_SERVER);
    const sysInput = document.getElementById('systemPrompt');
    if (sysInput) {
        sysInput.value = localStorage.getItem('systemPrompt') || '';
        sysInput.oninput = () => localStorage.setItem('systemPrompt', sysInput.value);
    }
    if (savedServerId && servers.some(s => s.id === savedServerId)) {
        serverSelect.value = savedServerId;
    }
    if (serverSelect) {
        serverSelect.addEventListener('change', load_models);
    }
    if (modelSelect) {
        modelSelect.addEventListener('change', () => {
            localStorage.setItem(STORAGE_ACTIVE_MODEL, modelSelect.value);
        });
    }
    if (chats.length === 0) {
        new_chat(); 
    } else {
        if (!activeChatId || !chats.some(c => c.id === activeChatId)) {
            activeChatId = chats[0].id;
        }
        render_chat_list();
    }
    document.getElementById('chatInput').onkeydown = e => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send_message(); }
    };
    document.getElementById('confirmDialog')?.addEventListener('close', () => {
    if (confirmResolver) resolve_confirm(false);
    });
    const chatInput = document.getElementById('chatInput');
    chatInput.oninput = () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = chatInput.scrollHeight + 'px';
    };
    render_servers_list();
    render_server_select();
    checkMobileSidebar();
    render_chat_list();
    load_models();
    render_messages();
});
navigator.serviceWorker?.register('./sw.js');


