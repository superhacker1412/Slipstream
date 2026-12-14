// Inlined into the road branch of the opaque material. st is in metres along
// the streamed road, so all wear stays fixed when the camera changes direction.
export const roadFinish=`
    vec2 p=st;
    float x=p.x,s=p.y,ax=abs(x);
    vec2 footprint=max(fwidth(p),vec2(.003,.005));
    float w=1.14*footprint.x;
    float aa=1.08*footprint.y;
    float detail=1.-smoothstep(18.,64.,dist);
    float grit=1.-smoothstep(.012,.112,footprint.y);

    // The aggregate sheet is 1536 px across. Its individual texels double as
    // bilinearly filtered noise for larger, irregular areas of resurfacing.
    vec2 roadUV=vec2(x*.38,s*.094);
    float broad=textureLod(aggregate,mat2(.8,.6,-.6,.8)*roadUV/1536.,0.).r-.51;
    float streak=texture2D(aggregate,vec2(5.7*x+.043*s,.49*s-.6*x)/1536.).r-.51;
    vec3 grain=texture2D(tarmac,p/5.36).rgb-vec3(.349,.313,.276);
    float stone=texture2D(tarmac,vec2(s+.28*x,x-.28*s)/16.83).r-.349;
    float chips=texture2D(aggregate,p/17.13).r-.508;
    float pits=texture2D(aggregate,vec2(s+.31*x,x-.31*s)/8.51).r-.508;

    // Keep paint straight while the polished tracks drift slightly within each lane.
    float laneX=mod(x+1.85,3.7)-1.85;
    float tire=abs(laneX+.25*broad+.042*streak);
    float track=(tire-.995)*3.16;
    float wheel=exp(-track*track)*(1.-smoothstep(7.47,7.83,ax));
    float gutter=smoothstep(7.69,9.19,ax);
    vec3 asphalt=vec3(.484,.459,.431)+.72*grain+.38*stone;
    asphalt+=.057*broad+.053*streak+(.226*chips+.129*pits)*detail;
    asphalt*=1.-.028*tire-wheel*(.091+.16*broad+.075*streak);
    asphalt*=1.-.077*smoothstep(5.36,9.16,ax)-gutter*(.317-.24*streak);

    // Tar repairs along the paving joint and a recessed drain at the wall.
    float joint=ax-3.92+.099*broad+.046*streak+.056*stone+.009*chips;
    float seal=smoothstep(.045,.237,broad+.62*streak+.45*stone);
    float seamWidth=.009+.038*seal;
    float tar=stripe(joint,seamWidth,w);
    float drain=stripe(ax-8.91,.023,w);
    asphalt*=1.-tar*(.159+.184*seal)-.26*drain;
    asphalt*=1.-.37*smoothstep(8.89,9.22,ax);

    // Filter each stripe by its projected coverage down to subpixel widths.
    float nick=grit*(.019*chips+.011*pits+.049*stone);
    float sideWidth=.095+nick;
    float dashWidth=.079+nick;
    float side=stripe(ax-7.70,sideWidth,w);
    float dash=stripe(laneX,dashWidth,w);
    dash*=dashCoverage(s,2.25+nick,aa)*(1.-smoothstep(6.7,7.1,ax));
    float paint=max(dash,side);
    float scuff=smoothstep(.11,.32,-chips-.38*pits-1.38*stone);
    float opacity=clamp(.765+.18*broad+.165*streak+.49*grain.r-.46*scuff,.17,.92);
    rgb=mix(asphalt,vec3(.897,.888,.847)+.17*chips+.074*pits,paint*opacity);
    float crossJoint=stripe(mod(s+10.,24.)-12.,.015,aa);
    rgb*=1.-.16*crossJoint;
    if(tag>1.5){
      float deck=stripe(mod(s+24.,48.)-24.,.048,aa);
      rgb*=1.-.51*deck;
    }
    float cosV=clamp(abs(cameraPosition.y-pos.y)/max(.01,dist),0.,1.);
    float grazing=pow(1.-cosV,3.3);
    rgb+=vec3(.084,.089,.098)*grazing*(.80+.20*wheel)*(1.-.66*gutter-.44*paint);
    float d=-pos.z;
    float br=exp(-abs(d+2.4)*2.1-abs(abs(pos.x-playerX)-.81)*4.);
    rgb+=vec3(.32,.012,.003)*br*brake;
    float light=smoothstep(1.8,4.6,d)*(1.-smoothstep(5.,33.,d))*(1.-smoothstep(1.4,2.4+d*.22,abs(pos.x-playerX)));
    rgb*=col;
    rgb+=vec3(.92,.93,1.)*light*lamps*(.037+.29*beam+.088*rain);

    if(rain>.01&&capture<.5){
      float wet=rain*(tag==3.?.20:1.);
      // Wheel tracks displace water. Depressions give sharper reflections,
      // with broken highlights on exposed stone near their boundaries.
      float level=.44*broad+.29*streak+1.36*stone+.53*grain.g*grit-.074*wheel+.05*gutter;
      float film=smoothstep(-.167,.166,level);
      float broken=1.19-.87*film;
      vec2 q=gl_FragCoord.xy/frameSize;
      q.x=1.-q.x;
      float ripple=texture2D(tarmac,p*.83+vec2(.0,.076*sin(clock*3.3))).r-.349;
      // Fade micro-slopes as the projected footprint grows. Otherwise each
      // unresolved grain makes reflected poles and tail lights jump at speed.
      vec2 slope=vec2(stone,-.36*stone)+grit*(vec2(grain.r,ripple-grain.g)+vec2(pits,chips)*.32);
      q+=broken*(slope*vec2(.025,.066)+vec2(streak,broad)*vec2(.003,.007))*(.15+.85*detail);
      vec2 blur=vec2(.00055,.0015+.012*broken)*max(.12,1.-dist*.024);
      // Preserve the bright core in puddles. The broad lobe is only useful
      // on rough nearby pavement, not the thin horizon or a smooth film.
      float spread=.16*smoothstep(.3,.95,broken)*detail;
      vec3 glint=texture2D(reflectionMap,q).rgb*(.6-spread);
      glint+=.2*(texture2D(reflectionMap,q+blur).rgb+texture2D(reflectionMap,q-blur).rgb);
      if(spread>0.){
        glint+=.5*spread*(textureLod(reflectionMap,q+blur*2.3,0.).rgb+textureLod(reflectionMap,q-blur*2.3,0.).rgb);
      }
      float amount=wet*(.126+.34*film+(.433+.18*film)*grazing)*(1.-paint*.59);
      rgb*=1.-wet*(.451+.163*film)*(1.-paint*.78);
      vec3 linear=pow(max(rgb,vec3(.0)),vec3(2.2));
      linear=mix(linear,glint,clamp(amount,.0,.81));
      linear+=vec3(.24,.004,.001)*br*(.5*lamps+brake)*wet;
      rgb=pow(max(linear,vec3(.0)),vec3(.4545));
    }
    if(jetGlow>.001){
      vec2 jet=vec2((abs(x-playerX)-.70)*4.5,(pos.z-2.49)*(3.1-rain));
      float heat=jetGlow*exp(-dot(jet,jet))*(1.+rain*.47);
      rgb+=vec3(.32,.119,.038)*heat;
    }
`
