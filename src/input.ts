import Phaser from 'phaser';

export interface InputState {
  up: boolean; down: boolean; left: boolean; right: boolean;
  attack: boolean; // A on the NES pad: wooden spoon
  interact?: boolean; // E / pad Y: talk to or examine things (never swings the spoon)
  item: boolean;   // B on the NES pad: the found item (flamethrower); swings the spoon until one is found
}

// Keyboard (arrows/WASD, Space/J = A, X/K = B) merged with any connected gamepad
// (D-pad or left stick; bottom button = A, right or left face button = B).
export class Controls {
  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  constructor(private scene: Phaser.Scene) {
    this.keys = scene.input.keyboard!.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D,SPACE,J,X,K,E,B') as Record<string, Phaser.Input.Keyboard.Key>;
  }

  get pad(): Phaser.Input.Gamepad.Gamepad | undefined {
    return this.scene.input.gamepad?.pad1;
  }

  read(): InputState {
    const k = this.keys;
    const p = this.pad;
    const ax = p?.leftStick.x ?? 0, ay = p?.leftStick.y ?? 0;
    return {
      up: k.UP.isDown || k.W.isDown || !!p?.up || ay < -0.5,
      down: k.DOWN.isDown || k.S.isDown || !!p?.down || ay > 0.5,
      left: k.LEFT.isDown || k.A.isDown || !!p?.left || ax < -0.5,
      right: k.RIGHT.isDown || k.D.isDown || !!p?.right || ax > 0.5,
      attack: k.SPACE.isDown || k.J.isDown || !!p?.A,
      interact: k.E.isDown || !!p?.Y,
      item: k.X.isDown || k.K.isDown || k.B.isDown || !!p?.B || !!p?.X,
    };
  }
}
