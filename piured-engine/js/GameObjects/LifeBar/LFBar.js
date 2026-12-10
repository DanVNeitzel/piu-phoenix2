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
        this._beatManager=beatManager;this._effectTime=0;
        const width=kind==='double'?8:4,height=68/194;
        // Sample the visible frame directly from the supplied 2172 x 724 art.
        // Keep the original PNG intact, including its transparent padding.
        this._frameTexture=new THREE.TextureLoader().load('assets/img/phx2/barra_double.png');
        this._frameTexture.minFilter=THREE.LinearFilter;
        this._frameTexture.magFilter=THREE.LinearFilter;
        this._frameTexture.generateMipmaps=false;
        this._object=new THREE.Object3D();
        this._bar=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.ShaderMaterial({
            uniforms:{lifeFill:{value:.5},fullPulse:{value:0},meterAspect:{value:width/height},frameMap:{value:this._frameTexture},
                frameRect:{value:new THREE.Vector4(12,298,2146,116)},
                innerRect:{value:new THREE.Vector4(33/2146,26/116,2082/2146,59/116)}},
            vertexShader:`varying vec2 meterUv;
                void main(){meterUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader:`varying vec2 meterUv;
                uniform float lifeFill;uniform float meterAspect;uniform float fullPulse;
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
                            color=mix(color,vec3(1.),fullPulse*.32);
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
        this._tip=resourceManager.constructLifeBarTip();
        this._tip.material.map.repeat.set(1,.5);
        this._tip.material.map.offset.set(0,.5);
        this._tip.material.depthTest=false;this._tip.material.depthWrite=false;
        this._tip.scale.set(.6,.9,1);this._tip.position.set(0,-.0215*height,.04);
        this._tip.renderOrder=101;
        this._object.add(this._tip);
        this._width=width;
        this._motion=matchMedia('(prefers-reduced-motion:reduce)');
        this._fullGlow=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.ShaderMaterial({
            uniforms:{glowTime:{value:0},meterAspect:{value:width/height}},
            vertexShader:`varying vec2 glowUv;
                void main(){glowUv=uv;vec3 p=position;p.xy*=vec2(1.04,1.9);
                    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
            fragmentShader:`varying vec2 glowUv;uniform float glowTime;uniform float meterAspect;
                void main(){
                    vec2 p=(glowUv-.5)*vec2(1.04*meterAspect,1.9);
                    float halfWidth=meterAspect*.5-.12;
                    vec2 q=abs(p)-vec2(halfWidth-.07,.3);
                    float distanceToEdge=length(max(q,0.))+min(max(q.x,q.y),0.);
                    float halo=exp(-abs(distanceToEdge)*13.);
                    float pulse=.68+.22*sin(glowTime*5.);
                    float sweep=exp(-pow((glowUv.x-fract(glowTime*.3))/.08,2.));
                    float alpha=halo*(pulse+sweep*.3)*.48;
                    gl_FragColor=vec4(mix(vec3(.16,.65,1.),vec3(.72,1.,.84),glowUv.x),alpha);
                }`,
            transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending
        }));
        // Shader overscan leaves the geometry bounds stable when the glow appears.
        this._fullGlow.position.z=.03;this._fullGlow.renderOrder=99;
        this._fullGlow.frustumCulled=false;this._fullGlow.visible=false;
        this._object.add(this._fullGlow);
        this._markerGlow=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.ShaderMaterial({
            uniforms:{lifeFill:{value:.5},beatPulse:{value:1},effectTime:{value:0}},
            vertexShader:`varying vec2 pulseUv;
                void main(){pulseUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
            fragmentShader:`varying vec2 pulseUv;uniform float lifeFill;uniform float beatPulse;uniform float effectTime;
                void main(){
                    float x=(pulseUv.x-33./2146.)/(2082./2146.);
                    float y=(pulseUv.y-26./116.)/(59./116.);
                    float behind=lifeFill-x;
                    float length=.035+.095*beatPulse;
                    float tail=step(0.,behind)*(1.-smoothstep(0.,length,behind));
                    float core=exp(-pow((y-.5)/.3,2.));
                    float stripe=.55+.45*cos((behind*65.-effectTime*4.)*6.28318);
                    float mask=step(0.,x)*step(x,lifeFill)*step(0.,y)*step(y,1.);
                    float alpha=tail*core*stripe*(.32+.48*beatPulse)*mask;
                    gl_FragColor=vec4(mix(vec3(.06,.35,1.),vec3(.65,1.,1.),core),alpha);
                }`,
            transparent:true,depthTest:false,depthWrite:false,blending:THREE.AdditiveBlending
        }));
        this._markerGlow.position.z=.035;this._markerGlow.renderOrder=100;
        this._object.add(this._markerGlow);
        this.setsize(.5);
    }
    setsize(value){
        const life=Math.max(0,Math.min(1,Number(value)||0));
        this._bar.material.uniforms.lifeFill.value=life;
        const left=this._width*(33/2146-.5),right=left+this._width*2082/2146;
        const halfTip=this._tip.geometry.parameters.width*this._tip.scale.x/2;
        this._tip.position.x=Math.max(left+halfTip,Math.min(right-halfTip,left+(right-left)*life));
        this._tip.visible=life>0;
        this._markerGlow.visible=life>0;
        this._markerGlow.material.uniforms.lifeFill.value=life;
        this._bar.material.uniforms.fullPulse.value=0;
        if(life<1||!this._fullGlow.visible)this._fullGlow.material.uniforms.glowTime.value=0;
        this._fullGlow.visible=life>=1;
    }
    update(delta){
        const reduced=this._motion.matches;
        this._effectTime=reduced?0:this._effectTime+Math.max(0,Math.min(Number(delta)||0,.1));
        const audioTime=Number(this._beatManager?.currentAudioTimeReal),bpm=Math.max(1,Number(this._beatManager?.currentBPM)||120);
        const phase=((Number.isFinite(audioTime)&&audioTime>=0?audioTime:this._effectTime)*bpm/60)%1;
        const pulse=reduced ? .45 : Math.pow(1-phase,2);
        this._tip.material.opacity=reduced?1:.72+.28*Math.cos(this._effectTime*14.);
        this._markerGlow.material.uniforms.beatPulse.value=pulse;
        this._markerGlow.material.uniforms.effectTime.value=this._effectTime;
        if(!this._fullGlow.visible)return;
        this._bar.material.uniforms.fullPulse.value=reduced ? .1 : .2+.8*pulse;
        const time=this._fullGlow.material.uniforms.glowTime;
        time.value=this._effectTime;
    }
    get object(){return this._object;}
}
