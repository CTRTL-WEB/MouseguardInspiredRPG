
import * as Phaser from 'phaser';

class ForestScene extends Phaser.Scene {
    constructor() {
        super('ForestScene');
    }

    create() {
        this.cameras.main.setBackgroundColor('#263b2b');

        const graphics = this.add.graphics();

        // Grass
        graphics.fillStyle(0x496b3a);
        graphics.fillRect(0, 0, 160, 144);

        // Trees
        graphics.fillStyle(0x263b2b);
        graphics.fillRect(10, 20, 20, 30);
        graphics.fillRect(120, 35, 25, 30);
        graphics.fillRect(40, 100, 25, 30);

        // Mouse body
        graphics.fillStyle(0x8b6845);
        graphics.fillRect(72, 65, 16, 20);

        // Mouse head
        graphics.fillStyle(0xd5b18a);
        graphics.fillRect(75, 58, 10, 10);

        // Title
        this.add.text(80, 10, 'MOUSE GUARD', {
            fontSize: '9px',
            color: '#ffffff'
        }).setOrigin(0.5);
    }
}

const config = {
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
};

new Phaser.Game(config);
