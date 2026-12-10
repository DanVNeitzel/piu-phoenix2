/*
 * # Copyright (C) Pedro G. Bascoy
 # This file is part of piured-engine <https://github.com/piulin/piured-engine>.
 #
 # piured-engine is free software: you can redistribute it and/or modify
 # it under the terms of the GNU General Public License as published by
 # the Free Software Foundation, either version 3 of the License, or
 # (at your option) any later version.
 #
 # piured-engine is distributed in the hope that it will be useful,
 # but WITHOUT ANY WARRANTY; without even the implied warranty of
 # MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 # GNU General Public License for more details.
 #
 # You should have received a copy of the GNU General Public License
 # along with piured-engine.If not, see <http://www.gnu.org/licenses/>.
 *
 */
"use strict"; // good practice - see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Strict_mode



class LifeBar extends GameObject {


    _bar ;
    _barSize ;

    _beatManager ;
    _animationRate ;
    _object ;

    constructor(resourceManager, beatManager, kind) {
        super(resourceManager);
        this._beatManager = beatManager ;
        this._object = new THREE.Object3D() ;

        this._bar = this.setUpBar(kind) ;
        this._electric = new LFBarElectric(resourceManager,kind);
        this._object.add(this._electric.object);

        this._barSize = 0.5 ;
        this.setsize(this._barSize);

    }


    get barSize() {
        return this._barSize;
    }

    setsize(size) {

        this._barSize = Math.max(0,Math.min(1,Number(size)||0));
        this._bar.setsize(this._barSize);
        this._electric.setLife(this._barSize);

    }



    setCombo(combo) {
        this._electric.setCombo(combo);
    }

    setUpBar(kind) {
        let bar = new LFBar(this._resourceManager, this._beatManager, kind) ;
        bar.object.position.z = 0.02 ;
        this._object.add(bar.object) ;
        return bar ;
    }



    ready() {

    }


    update(delta) {

    }

    get object() {
        return this._object;
    }



}
