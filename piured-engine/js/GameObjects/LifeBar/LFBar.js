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

class LFBar extends GameObject {
    constructor(resourceManager, beatManager, kind) {
        super(resourceManager);
        this.kind=kind;
        const width=kind==='double'?8:4,height=68/194;
        // Sample the visible frame directly from the supplied 2172 x 724 art.
        // Keep the original PNG intact, including its transparent padding.
        this._frameTexture=new THREE.TextureLoader().load('assets/img/phx2/barra_double.png');
        this._frameTexture.minFilter=THREE.LinearFilter;
        this._frameTexture.magFilter=THREE.LinearFilter;
        this._frameTexture.generateMipmaps=false;
        this._object=new THREE.Object3D();
        this._bar=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.ShaderMaterial({
            uniforms:{lifeFill:{value:.5},meterAspect:{value:width/height},frameMap:{value:this._frameTexture},
                frameRect:{value:new THREE.Vector4(12,298,2146,116)},
                innerRect:{value:new THREE.Vector4(33/2146,26/116,2082/2146,59/116)}},
            vertexShader:`varying vec2 meterUv;
                void main(){meterUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader:`varying vec2 meterUv;
                uniform float lifeFill;uniform float meterAspect;
                uniform sampler2D frameMap;uniform vec4 frameRect;uniform vec4 innerRect;
                float roundedBox(vec2 p,vec2 halfSize,float radius){
                    vec2 q=abs(p)-halfSize+radius;
                    return min(max(q.x,q.y),0.)+length(max(q,0.))-radius;
                }
                vec3 rainbow(float x){
                    if(x<.15)return mix(vec3(1.,.24,.08),vec3(1.,1.,.05),x/.15);
                    if(x<.37)return mix(vec3(1.,1.,.05),vec3(.14,1.,.12),(x-.15)/.22);
                    if(x<.61)return mix(vec3(.14,1.,.12),vec3(.05,.98,1.),(x-.37)/.24);
                    if(x<.81)return mix(vec3(.05,.98,1.),vec3(.16,.24,1.),(x-.61)/.2);
                    return mix(vec3(.16,.24,1.),vec3(.95,.12,1.),(x-.81)/.19);
                }
                void main(){
                    vec2 pixel=frameRect.xy+.5+vec2(meterUv.x,1.-meterUv.y)*(frameRect.zw-1.);
                    vec4 frame=texture2D(frameMap,vec2(pixel.x/2172.,1.-pixel.y/724.));
                    vec2 fillUv=(meterUv-innerRect.xy)/innerRect.zw;
                    vec2 size=innerRect.zw*vec2(meterAspect,1.);
                    float aperture=roundedBox((fillUv-.5)*size,size*.5,.035);
                    float inside=1.-step(0.,aperture);
                    vec3 color=vec3(.008,.018,.014);
                    if(inside>0.){
                        float x=fillUv.x;
                        if(lifeFill>0. && x<=lifeFill){
                            float shine=1.-pow(abs(fillUv.y-.5)*2.,2.);
                            color=rainbow(x)*(.65+.35*shine);
                            color=mix(color,vec3(1.),.3*exp(-pow((fillUv.y-.7)/.11,2.)));
                            // The illuminated leading edge follows life; the spectrum stays fixed.
                            float tip=exp(-pow((x-lifeFill)*meterAspect/.025,2.));
                            color=mix(color,vec3(.8,1.,1.),tip*.95);
                        }
                    }
                    float alpha=frame.a+inside*(1.-frame.a);
                    vec3 composed=frame.rgb*frame.a+color*inside*(1.-frame.a);
                    gl_FragColor=vec4(composed/max(alpha,.0001),alpha);
                }`,
            transparent:true,depthWrite:false,depthTest:false
        }));
        this._bar.material.addEventListener('dispose',()=>this._frameTexture.dispose());
        this._object.add(this._bar);
    }
    setsize(value){this._bar.material.uniforms.lifeFill.value=Math.max(0,Math.min(1,Number(value)||0));}
    get object(){return this._object;}
}
