// 关卡配置
const LEVEL_CONFIG = {
    1: {
        name: '简单关卡',
        CARD_TYPES: 4, // 卡片类型数量
        SLOT_SIZE: 7, // 槽位数量
        LAYERS: 2, // 层数
        CARDS_PER_TYPE: 6, // 每种类型的卡片数量（总共24张）
        difficulty: 'easy'
    },
    2: {
        name: '困难关卡',
        CARD_TYPES: 10, // 卡片类型数量
        SLOT_SIZE: 7, // 槽位数量
        LAYERS: 5, // 层数
        CARDS_PER_TYPE: 18, // 每种类型18张（3的倍数），总共180张
        difficulty: 'hard'
    }
};

const MAX_LEVEL = 2; // 最大关卡数

// 游戏状态
const gameState = {
    cards: [],
    slots: [],
    history: [],
    level: 1,
    remaining: 0,
    isGameOver: false
};

// 卡片图标
const CARD_ICONS = ['🐑', '🐶', '🐱', '🐰', '🐻', '🐼', '🐨', '🦊'];

// 初始化游戏
function initGame() {
    gameState.cards = [];
    gameState.slots = [];
    gameState.history = [];
    gameState.isGameOver = false;
    
    generateCards();
    createSlots();
    renderGame();
    updateUI();
    hideOverlay();
}

// 生成卡片
function generateCards() {
    const cards = [];
    const config = LEVEL_CONFIG[gameState.level];
    
    if (gameState.level === 1) {
        // 第一关：简单模式 - 24张卡片，4种类型，每种6张
        for (let type = 1; type <= config.CARD_TYPES; type++) {
            for (let i = 0; i < config.CARDS_PER_TYPE; i++) {
                cards.push({
                    id: `${type}-${i}`,
                    type: type,
                    icon: CARD_ICONS[(type - 1) % CARD_ICONS.length],
                    layer: Math.floor(Math.random() * config.LAYERS),
                    x: Math.random() * 0.8 + 0.1,
                    y: Math.random() * 0.8 + 0.1,
                    visible: true,
                    blocked: false
                });
            }
        }
    } else if (gameState.level === 2) {
        // 第二关：困难模式 - 180张卡片，10种类型，每种18张（确保是3的倍数）
        // 为了更接近200张，我们可以让部分类型多几张，但确保每种都是3的倍数
        // 方案：6种类型各21张（126张）+ 4种类型各18张（72张）= 198张
        const typeCounts = [];
        for (let i = 0; i < config.CARD_TYPES; i++) {
            // 前6种类型各21张，后4种类型各18张，总共198张
            typeCounts.push(i < 6 ? 21 : 18);
        }
        
        for (let type = 1; type <= config.CARD_TYPES; type++) {
            const count = typeCounts[type - 1];
            for (let i = 0; i < count; i++) {
                // 第二关使用更密集的分布，增加难度
                cards.push({
                    id: `${type}-${i}`,
                    type: type,
                    icon: CARD_ICONS[(type - 1) % CARD_ICONS.length],
                    layer: Math.floor(Math.random() * config.LAYERS),
                    // 更紧凑的分布，增加重叠可能性
                    x: Math.random() * 0.7 + 0.15,
                    y: Math.random() * 0.7 + 0.15,
                    visible: true,
                    blocked: false
                });
            }
        }
    }
    
    // 打乱顺序
    shuffleArray(cards);
    
    // 计算哪些卡片被遮挡
    calculateBlockedCards(cards);
    
    gameState.cards = cards;
    gameState.remaining = cards.length;
}

// 计算被遮挡的卡片
function calculateBlockedCards(cards) {
    const config = LEVEL_CONFIG[gameState.level];
    const overlapThreshold = gameState.level === 2 ? 0.08 : 0.12; // 第二关更严格的重叠检测
    
    cards.forEach(card => {
        card.blocked = false;
    });
    
    // 检查每张卡片是否被其他卡片遮挡
    cards.forEach(card => {
        if (!card.visible) return;
        
        const overlapping = cards.filter(other => {
            if (other.id === card.id || !other.visible) return false;
            if (other.layer <= card.layer) return false;
            
            // 重叠检测（基于位置，考虑卡片大小）
            const dx = Math.abs(card.x - other.x);
            const dy = Math.abs(card.y - other.y);
            return dx < overlapThreshold && dy < overlapThreshold;
        });
        
        card.blocked = overlapping.length > 0;
    });
}

// 创建槽位
function createSlots() {
    const config = LEVEL_CONFIG[gameState.level];
    gameState.slots = [];
    for (let i = 0; i < config.SLOT_SIZE; i++) {
        gameState.slots.push({
            id: i,
            card: null
        });
    }
}

// 渲染游戏
function renderGame() {
    const gameBoard = document.getElementById('gameBoard');
    const slotContainer = document.getElementById('slotContainer');
    
    // 清空
    gameBoard.innerHTML = '';
    slotContainer.innerHTML = '';
    
    // 渲染卡片（按层排序）
    const visibleCards = gameState.cards.filter(c => c.visible);
    visibleCards.sort((a, b) => a.layer - b.layer);
    
    visibleCards.forEach(card => {
        const cardElement = createCardElement(card);
        gameBoard.appendChild(cardElement);
    });
    
    // 渲染槽位
    gameState.slots.forEach(slot => {
        const slotElement = createSlotElement(slot);
        slotContainer.appendChild(slotElement);
    });
}

// 创建卡片元素
function createCardElement(card) {
    const div = document.createElement('div');
    div.className = `card card-type-${card.type}`;
    div.textContent = card.icon;
    div.dataset.cardId = card.id;
    
    // 第二关卡片更小
    if (gameState.level === 2) {
        div.style.width = '45px';
        div.style.height = '45px';
        div.style.fontSize = '1.5em';
    }
    
    if (card.blocked) {
        div.classList.add('blocked');
    }
    
    // 设置位置（使用百分比，更灵活）
    div.style.position = 'absolute';
    div.style.left = `${card.x * 85}%`; // 留出一些边距
    div.style.top = `${card.y * 85}%`;
    div.style.zIndex = card.layer + 1;
    
    div.addEventListener('click', () => handleCardClick(card));
    
    return div;
}

// 创建槽位元素
function createSlotElement(slot) {
    const div = document.createElement('div');
    div.className = 'slot';
    div.dataset.slotId = slot.id;
    
    if (slot.card) {
        div.classList.add('filled');
        div.textContent = slot.card.icon;
        div.classList.add(`card-type-${slot.card.type}`);
    }
    
    // 检查是否满了
    const config = LEVEL_CONFIG[gameState.level];
    const filledSlots = gameState.slots.filter(s => s.card !== null).length;
    if (filledSlots >= config.SLOT_SIZE && !slot.card) {
        div.classList.add('full');
    }
    
    return div;
}

// 处理卡片点击
function handleCardClick(card) {
    if (gameState.isGameOver) return;
    if (card.blocked || !card.visible) return;
    
    // 保存历史状态
    saveHistory();
    
    // 找到第一个空槽位
    const emptySlot = gameState.slots.find(s => s.card === null);
    
    if (!emptySlot) {
        // 槽位已满，游戏失败
        gameOver(false);
        return;
    }
    
    // 将卡片放入槽位
    emptySlot.card = {
        type: card.type,
        icon: card.icon,
        id: card.id
    };
    
    // 移除卡片
    card.visible = false;
    gameState.remaining--;
    
    // 重新计算遮挡关系
    calculateBlockedCards(gameState.cards);
    
    // 检查三消
    checkMatches();
    
    // 更新UI
    renderGame();
    updateUI();
    
    // 检查游戏状态
    checkGameStatus();
}

// 检查三消
function checkMatches() {
    const slots = gameState.slots.filter(s => s.card !== null);
    
    // 按类型分组
    const typeGroups = {};
    slots.forEach(slot => {
        const type = slot.card.type;
        if (!typeGroups[type]) {
            typeGroups[type] = [];
        }
        typeGroups[type].push(slot);
    });
    
    // 检查是否有三张相同类型的卡片
    Object.keys(typeGroups).forEach(type => {
        if (typeGroups[type].length >= 3) {
            // 移除前三个
            for (let i = 0; i < 3; i++) {
                typeGroups[type][i].card = null;
            }
        }
    });
}

// 检查游戏状态
function checkGameStatus() {
    // 检查是否胜利
    const visibleCards = gameState.cards.filter(c => c.visible);
    if (visibleCards.length === 0) {
        gameOver(true);
        return;
    }
    
    // 检查是否还有可移动的卡片
    const movableCards = visibleCards.filter(c => !c.blocked);
    if (movableCards.length === 0) {
        // 检查槽位是否还有空间
        const emptySlots = gameState.slots.filter(s => s.card === null).length;
        if (emptySlots === 0) {
            gameOver(false);
        }
    }
}

// 游戏结束
function gameOver(won) {
    gameState.isGameOver = true;
    
    const overlay = document.getElementById('gameOverlay');
    const title = document.getElementById('overlayTitle');
    const message = document.getElementById('overlayMessage');
    const btn = document.getElementById('overlayBtn');
    
    if (won) {
        if (gameState.level >= MAX_LEVEL) {
            // 所有关卡完成
            title.textContent = '🏆 恭喜完成所有关卡！';
            message.textContent = '你成功通关了所有关卡，太厉害了！';
            btn.textContent = '重新开始';
        } else {
            // 进入下一关
            title.textContent = '🎉 恭喜通关！';
            message.textContent = `第${gameState.level}关完成！准备进入第${gameState.level + 1}关...`;
            btn.textContent = '下一关';
            gameState.level++;
        }
    } else {
        title.textContent = '😢 游戏结束';
        message.textContent = '槽位已满，无法继续游戏';
        btn.textContent = '重新开始';
    }
    
    overlay.classList.add('show');
}

// 保存历史状态
function saveHistory() {
    const state = {
        cards: JSON.parse(JSON.stringify(gameState.cards)),
        slots: JSON.parse(JSON.stringify(gameState.slots)),
        remaining: gameState.remaining
    };
    gameState.history.push(state);
    
    // 限制历史记录数量
    if (gameState.history.length > 10) {
        gameState.history.shift();
    }
}

// 撤销
function undo() {
    if (gameState.history.length === 0 || gameState.isGameOver) return;
    
    const previousState = gameState.history.pop();
    gameState.cards = previousState.cards;
    gameState.slots = previousState.slots;
    gameState.remaining = previousState.remaining;
    
    calculateBlockedCards(gameState.cards);
    renderGame();
    updateUI();
}

// 洗牌
function shuffle() {
    if (gameState.isGameOver) return;
    
    saveHistory();
    
    const config = LEVEL_CONFIG[gameState.level];
    
    // 重新随机化可见卡片的位置
    const visibleCards = gameState.cards.filter(c => c.visible);
    visibleCards.forEach(card => {
        if (gameState.level === 2) {
            // 第二关：更紧凑的分布
            card.x = Math.random() * 0.75 + 0.1;
            card.y = Math.random() * 0.75 + 0.1;
        } else {
            card.x = Math.random() * 0.8 + 0.1;
            card.y = Math.random() * 0.8 + 0.1;
        }
        card.layer = Math.floor(Math.random() * config.LAYERS);
    });
    
    calculateBlockedCards(gameState.cards);
    renderGame();
}

// 更新UI
function updateUI() {
    document.getElementById('level').textContent = `${gameState.level}/${MAX_LEVEL}`;
    document.getElementById('remaining').textContent = gameState.remaining;
}

// 隐藏遮罩层
function hideOverlay() {
    const overlay = document.getElementById('gameOverlay');
    overlay.classList.remove('show');
}

// 工具函数：打乱数组
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// 事件监听
document.addEventListener('DOMContentLoaded', () => {
    initGame();
    
    document.getElementById('restartBtn').addEventListener('click', () => {
        gameState.level = 1; // 重置到第一关
        initGame();
    });
    
    document.getElementById('undoBtn').addEventListener('click', undo);
    
    document.getElementById('shuffleBtn').addEventListener('click', shuffle);
    
    document.getElementById('overlayBtn').addEventListener('click', () => {
        hideOverlay();
        if (gameState.level > MAX_LEVEL) {
            // 如果超过最大关卡，重置为第一关
            gameState.level = 1;
        }
        initGame();
    });
});

