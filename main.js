const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 300 }, debug: false }
    },
    scene: {
        preload,
        create,
        update
    }
};

let player, enemy, cursors, attackKey, rollKey;
let stamina = 100;
let staminaRegenRate = 1; // per second
let isRolling = false;
let rollDuration = 0.2; // seconds
let rollTimer = 0;
let invincible = false;
let invincibleTimer = 0;
let lastHitTime = 0;
const invincibilityDuration = 1.0; // seconds

function preload() {
    // We'll use rectangles as placeholders; replace with sprites later.
    this.load.image('player', 'https://labs.phaser.io/assets/player.png');
    this.load.image('enemy', 'https://labs.phaser.io/assets/enemy1.png');
    this.load.image('tile', 'https://labs.phaser.io/assets/tiles.png');
}

function create() {
    // Background
    this.add.rectangle(400, 300, 800, 600, '#0a0a0a');

    // Player: a simple rectangle with physics body
    player = this.physics.add.sprite(400, 300, 'player');
    player.setCollideWorldBounds(true);
    player.setSize(32, 32); // adjust hitbox

    // Enemy
    enemy = this.physics.add.sprite(600, 300, 'enemy');
    enemy.setCollideWorldBounds(true);
    enemy.setSize(32, 32);

    // Input
    cursors = this.input.keyboard.createCursorKeys();
    attackKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    rollKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);

    // Camera follow player
    this.camer.main.startFollow(player);

    // UI element for stamina will be updated in update()

    // Simple text for debug
    this.add.text(10, 10, 'Dark Souls 2D Prototype', { font: '18px sans-serif', fill: '#fff' });
}

function update(time, delta) {
    // --- Player Movement ---
    const speed = 150;
    let velocityX = 0;
    let velocityY = 0;

    if (!isRolling) {
        if (cursors.left.isDown || cursors.a.isDown) velocityX = -speed;
        if (cursors.right.isDown || cursors.d.isDown) velocityX = speed;
        if (cursors.up.isDown || cursors.w.isDown) velocityY = -speed;
        if (cursors.down.isDown || cursors.s.isDown) velocityY = speed;
    }

    // Apply movement, but reduce speed when rolling? We'll just set velocity.
    player.setVelocityX(velocityX);
    player.setVelocityY(velocityY);

    // --- Stamina Regeneration ---
    if (stamina < 100 && !isRolling) {
        stamina += staminaRegenRate * delta / 1000;
        if (stamina > 100) stamina = 100;
        document.getElementById('staminaFill').style.width = stamina + '%';
    }

    // --- Attack ---
    if (Phaser.Input.Keyboard.JustDown(attackKey)) {
        if (stamina >= 20) {
            stamina -= 20;
            document.getElementById('staminaFill').style.width = stamina + '%';
            // Simple melee: push enemy back or deal damage on overlap
            const dx = player.x - enemy.x;
            const dy = player.y - enemy.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < 64) {
                // Deal damage: just log or handle health later
                console.log('Hit enemy!');
                // Push enemy away
                enemy.setVelocityX(dx * 2);
                enemy.setVelocityY(dy * 2);
            }
        }
    }

    // --- Roll (Shift) ---
    if (Phaser.Input.Keyboard.JustDown(rollKey)) {
        if (stamina >= 30 && !isRolling) {
            stamina -= 30;
            isRolling = true;
            rollTimer = rollDuration * 1000; // ms
            invincible = true;
            invincibleTimer = invincibilityDuration * 1000;
            // Set roll direction based on current movement direction
            let rollDirX = 0, rollDirY = 0;
            if (cursors.left.isDown || cursors.a.isDown) rollDirX = -1;
            else if (cursors.right.isDown || cursors.d.isDown) rollDirX = 1;
            if (cursors.up.isDown || cursors.w.isDown) rollDirY = -1;
            else if (cursors.down.isDown || cursors.s.isDown) rollDirY = 1;
            // If no direction, roll backwards (opposite of last movement)
            if (rollDirX === 0 && rollDirY === 0) {
                rollDirX = -player.body.velocity.x / Math.max(Math.abs(player.body.velocity.x), 1);
                rollDirY = -player.body.velocity.y / Math.max(Math.abs(player.body.velocity.y), 1);
                if (isNaN(rollDirX)) rollDirX = 1;
                if (isNaN(rollDirY)) rollDirY = 1;
            }
            player.setVelocityX(rollDirX * 400);
            player.setVelocityY(rollDirY * 400);
        }
    }

    // --- Roll Timer ---
    if (isRolling) {
        rollTimer -= delta;
        if (rollTimer <= 0) {
            isRolling = false;
            player.setVelocityX(0);
            player.setVelocityY(0);
        }
    }

    // --- Invincibility Timer ---
    if (invincible) {
        invincibleTimer -= delta;
        if (invincibleTimer <= 0) {
            invincible = false;
        } else {
            // Flash player sprite for visual feedback
            const alpha = Math.abs(Math.sin(invincibleTimer * 10)) * 0.5 + 0.5;
            player.setAlpha(alpha);
        }
    } else {
        player.setAlpha(1);
    }

    // --- Enemy AI: simple pursuit ---
    // Move towards player
    const enemySpeed = 80;
    const ex = player.x - enemy.x;
    const ey = player.y - enemy.y;
    const edist = Math.sqrt(ex*ex + ey*ey);
    if (edist > 0) {
        enemy.setVelocityX((ex / edist) * enemySpeed);
        enemy.setVelocityY((ey / edist) * enemySpeed);
    }

    // Enemy collision with player deals damage if not invincible
    if (Phaser.Physics.Arcade.CheckCircleOverlap(player, 32, enemy, 32, false)) {
        if (!invincible && time - lastHitTime > 1000) {
            lastHitTime = time;
            console.log('Player hit! Health decreasing...');
            // Could reduce player health here; for prototype just log
            // Briefly make player invincible after hit
            invincible = true;
            invincibleTimer = 0.8 * 1000;
        }
    }
}

new Phaser.Game(config);