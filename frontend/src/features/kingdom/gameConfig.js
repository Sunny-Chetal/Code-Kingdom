import Phaser from 'phaser'
import KingdomScene from './scenes/KingdomScene'

// Reference: https://www.youtube.com/watch?v=hI_LS8bdkM4&t=2113s
export const gameConfig = {
  type: Phaser.AUTO,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#87CEEB',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  physics: {
    default: 'arcade',
    arcade: {
        gravity: { x: 0, y: 0 },
        debug: false
    }
  },
  scene: [KingdomScene]
}
