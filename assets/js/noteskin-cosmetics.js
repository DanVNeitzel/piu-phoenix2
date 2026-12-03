/* Per-stage material finishes. Geometry, UV animation and judgment logic stay intact. */
(function(root){
  'use strict';
  function apply(manager,config){
    if(!manager||config.noteskin!=='PHOENIX2'||config.coop||!root.PiuProfiles.hasProgression(config.profileId))return false;
    const variant=root.PiuShop.palette(config.noteskinVariant,config.profileId);if(!variant)return false;
    function finish(material){
      if(!material||material.userData.shopVariant)return;
      material.color.setRGB(...variant.tint);material.userData.shopVariant=variant.id;
      const compile=material.onBeforeCompile,cache=material.customProgramCacheKey;
      material.onBeforeCompile=function(shader,renderer){
        compile.call(this,shader,renderer);
        shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb += vec3(0.025) * smoothstep(0.94, 1.0, sin((gl_FragCoord.x + gl_FragCoord.y) * 0.35));');
      };
      material.customProgramCacheKey=function(){return cache.call(this)+'-shop-'+variant.id;};material.needsUpdate=true;
    }
    for(const entry of Object.values(manager._materialsDict.NOTESKINS.PHOENIX2))finish(entry.material);
    for(const name of ['constructStepNote','constructStepNoteCloned','constructHoldExtensible','constructHoldCap','constructStepBounce']){
      const original=manager[name];manager[name]=function(kind,noteskin){const mesh=original.call(this,kind,noteskin);if(noteskin==='PHOENIX2')finish(mesh?.material);return mesh;};
    }
    return true;
  }
  root.PiuNoteskinCosmetics={apply};
})(globalThis);
