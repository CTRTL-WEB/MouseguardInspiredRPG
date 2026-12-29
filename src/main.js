import * as Phaser from 'phaser';

class ForestScene extends Phaser.Scene {
    constructor() {
        super('ForestScene');
    }

    preload() {
        this.load.tilemapTiledJSON('route01', '/assets/maps/Route_01.tmj');

        this.load.image('ground', '/assets/sprites/Ground-1.png');
        this.load.image('bushes', '/assets/sprites/Bushes-1.png');
        this.load.image('trees1', '/assets/sprites/Tree-1.png');
        this.load.image('trees2', '/assets/sprites/Trees-2.png');

        const directions = ['Left', 'Right'];
        const frames = ['A', 'B', 'C', 'D'];

        for (const direction of directions) {
            for (const frame of frames) {
                const key = `timon-${direction.toLowerCase()}-${frame.toLowerCase()}`;

                this.load.image(
                    key,
                    `/assets/Timon/Run/Run-${direction}-${frame}.png`
                );
            }
        }

        this.load.on('loaderror', file => {
            console.error('Failed to load asset:', file.key, file.src);
        });
    }

    create() {
        const map = this.make.tilemap({ key: 'route01' });

        const tilesets = [
            map.addTilesetImage('Ground_Out_1', 'ground'),
            map.addTilesetImage('Bushes-1', 'bushes'),
            map.addTilesetImage('Trees_1', 'trees1'),
            map.addTilesetImage('Trees_2', 'trees2')
        ];

        if (tilesets.some(tileset => !tileset)) {
            console.error('Tileset loading failed.');
            return;
        }

        this.worldBounds = {
            left: 0,
            top: -256,
            right: 512,
            bottom: 512
        };

        for (const name of map.getTileLayerNames()) {
            if (name === 'Trees') {
                this.createTimon();
            }

            map.createLayer(name, tilesets);
        }

        if (!this.player) {
            this.createTimon();
        }

        const collisionLayer = map.getObjectLayer('Collision');

        if (!collisionLayer) {
            console.error('Could not find Tiled object layer: Collision');
            this.collisions = [];
        } else {
            this.collisions = collisionLayer.objects
                .filter(object => object.width > 0 && object.height > 0)
                .map(object => {
                    const properties = {};

                    for (const property of object.properties || []) {
                        properties[property.name] = property.value;
                    }

                    return {
                        x: object.x,
                        y: object.y,
                        width: object.width,
                        height: object.height,
                        type: String(properties.type || 'solid').trim().toLowerCase(),
                        blocksFrom: String(properties.blocksFrom || '').trim().toLowerCase()
                    };
                });

            console.log('Loaded collision rectangles:', this.collisions);
        }

        this.keys = this.input.keyboard.addKeys({
            up: 'UP',
            down: 'DOWN',
            left: 'LEFT',
            right: 'RIGHT',
            w: 'W',
            a: 'A',
            s: 'S',
            d: 'D'
        });

        this.input.keyboard.enabled = true;

        this.game.canvas.setAttribute('tabindex', '0');
        this.game.canvas.focus();

        this.moveSpeed = 75;

        this.camera = this.cameras.main;

        this.camera.setBounds(
            this.worldBounds.left,
            this.worldBounds.top,
            this.worldBounds.right - this.worldBounds.left,
            this.worldBounds.bottom - this.worldBounds.top
        );

        this.updateCamera();

        console.log('Timon ready. Use WASD or arrow keys.');
    }

    createTimon() {
        for (const direction of ['left', 'right']) {
            this.anims.create({
                key: `timon-run-${direction}`,
                frames: ['a', 'b', 'c', 'd'].map(frame => ({
                    key: `timon-${direction}-${frame}`
                })),
                frameRate: 8,
                repeat: -1
            });
        }

        this.facing = 'right';

        this.player = this.add.sprite(
            120,
            216,
            'timon-right-a'
        );

        this.player.setDisplaySize(24, 16);
        this.player.setDepth(10);

        // Collision hitbox: 12x12 pixels.
        this.hitboxWidth = 8;
        this.hitboxHeight = 8;
    }

    getPlayerBounds(x, y) {
        const halfWidth = this.hitboxWidth / 2;
        const halfHeight = this.hitboxHeight / 2;

        return {
            left: x - halfWidth,
            right: x + halfWidth,
            top: y - halfHeight,
            bottom: y + halfHeight
        };
    }

    rectanglesOverlap(a, b) {
        return (
            a.left < b.right &&
            a.right > b.left &&
            a.top < b.bottom &&
            a.bottom > b.top
        );
    }

    isBlocked(nextX, nextY, direction) {
        const previous = this.getPlayerBounds(
            this.player.x,
            this.player.y
        );

        const next = this.getPlayerBounds(nextX, nextY);

        for (const obstacle of this.collisions) {
            const rect = {
                left: obstacle.x,
                right: obstacle.x + obstacle.width,
                top: obstacle.y,
                bottom: obstacle.y + obstacle.height
            };

            if (obstacle.type === 'one-way') {
                if (obstacle.blocksFrom !== direction) continue;

                const horizontalOverlap =
                    next.left < rect.right &&
                    next.right > rect.left;

                const verticalOverlap =
                    next.top < rect.bottom &&
                    next.bottom > rect.top;

                if (direction === 'down' &&
                    horizontalOverlap &&
                    previous.bottom <= rect.top &&
                    next.bottom > rect.top) return true;

                if (direction === 'up' &&
                    horizontalOverlap &&
                    previous.top >= rect.bottom &&
                    next.top < rect.bottom) return true;

                if (direction === 'right' &&
                    verticalOverlap &&
                    previous.right <= rect.left &&
                    next.right > rect.left) return true;

                if (direction === 'left' &&
                    verticalOverlap &&
                    previous.left >= rect.right &&
                    next.left < rect.right) return true;

            } else if (obstacle.type === 'solid') {
                if (this.rectanglesOverlap(next, rect)) {
                    return true;
                }
            }
        }

        return false;
    }

    update(time, delta) {
        if (!this.player || !this.keys) return;

        let horizontal = 0;
        let vertical = 0;

        if (this.keys.left.isDown || this.keys.a.isDown) {
            horizontal = -1;
        } else if (this.keys.right.isDown || this.keys.d.isDown) {
            horizontal = 1;
        } else if (this.keys.up.isDown || this.keys.w.isDown) {
            vertical = -1;
        } else if (this.keys.down.isDown || this.keys.s.isDown) {
            vertical = 1;
        }

        const moving = horizontal !== 0 || vertical !== 0;

        if (horizontal < 0) this.facing = 'left';
        if (horizontal > 0) this.facing = 'right';

        if (moving) {
            const elapsed = Math.min(delta, 50) / 1000;
            const movement = this.moveSpeed * elapsed;

            let nextX = this.player.x;
            let nextY = this.player.y;

            if (horizontal !== 0) {
                const direction = horizontal > 0 ? 'right' : 'left';
                const candidateX = nextX + horizontal * movement;

                if (!this.isBlocked(candidateX, nextY, direction)) {
                    nextX = candidateX;
                }
            }

            if (vertical !== 0) {
                const direction = vertical > 0 ? 'down' : 'up';
                const candidateY = nextY + vertical * movement;

                if (!this.isBlocked(nextX, candidateY, direction)) {
                    nextY = candidateY;
                }
            }

            const halfWidth = this.hitboxWidth / 2;
            const halfHeight = this.hitboxHeight / 2;

            this.player.x = Phaser.Math.Clamp(
                nextX,
                this.worldBounds.left + halfWidth,
                this.worldBounds.right - halfWidth
            );

            this.player.y = Phaser.Math.Clamp(
                nextY,
                this.worldBounds.top + halfHeight,
                this.worldBounds.bottom - halfHeight
            );

            const animation = `timon-run-${this.facing}`;

            if (this.player.anims.currentAnim?.key !== animation) {
                this.player.play(animation);
            }
        } else {
            this.player.anims.stop();

            this.player.setTexture(
                `timon-${this.facing}-a`
            );
        }

        this.updateCamera();
    }

    updateCamera() {
        const camera = this.camera;

        const minX = this.worldBounds.left;
        const minY = this.worldBounds.top;
        const maxX = this.worldBounds.right - camera.width;
        const maxY = this.worldBounds.bottom - camera.height;

        camera.setScroll(
            Phaser.Math.Clamp(
                this.player.x - camera.width / 2,
                minX,
                maxX
            ),
            Phaser.Math.Clamp(
                this.player.y - camera.height / 2,
                minY,
                maxY
            )
        );
    }
}

new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: 160,
    height: 144,
    pixelArt: true,
    antialias: false,
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [ForestScene]
});