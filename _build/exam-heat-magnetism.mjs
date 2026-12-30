export const HEAT_MAGNETISM_EXAM = [
  {
    id: 'tf101', ch: 1, type: 'tf', src: '1-6',
    q: '气凝胶的细孔让其中的空气难以形成宏观对流，有助于降低传热。',
    opts: ['正确', '错误'], a: 0,
    ex: '气凝胶的孔隙细小，空气流动受限。大块空气内部则容易形成对流。'
  },
  {
    id: 'tf102', ch: 1, type: 'tf', src: '1-7',
    q: '两种材料的热导率相同，只要其中一种材料的单位体积热容更大，它的热扩散率就更大。',
    opts: ['正确', '错误'], a: 1,
    ex: String.raw`由 $a=\frac{\lambda}{\rho c_p}$ 可知，热导率相同时，单位体积热容 $\rho c_p$ 较大的材料热扩散率更小。`
  },
  {
    id: 'tf103', ch: 1, type: 'tf', src: '1-8',
    q: '热流垂直穿过两块叠合平板时，如果界面接触热阻不可忽略，总热阻中还应计入该接触热阻。',
    opts: ['正确', '错误'], a: 0,
    ex: String.raw`热流依次经过两块板和界面，按串联处理，$R_{\mathrm{tot}}=R_1+R_2+R_c^H$。`
  },
  {
    id: 'tf104', ch: 1, type: 'tf', src: '1-10',
    q: '只知道一个物体的反射率为零，就能断定它是黑体。',
    opts: ['正确', '错误'], a: 1,
    ex: '反射率、透射率和吸收率之和为 1。反射率为零时，能量仍可透过物体。黑体要求入射辐射全部被吸收。'
  },
  {
    id: 'tf105', ch: 1, type: 'tf', src: '1-12',
    q: '只要知道各向异性材料某一方向的线膨胀系数，就可以乘以 3 求出体膨胀系数。',
    opts: ['正确', '错误'], a: 1,
    ex: String.raw`$\alpha_V=3\alpha_L$ 适用于各向同性材料。各向异性材料的不同方向可以有不同的线膨胀系数。`
  },
  {
    id: 'tf106', ch: 1, type: 'tf', src: '1-13',
    q: '杆的温度即使处处相同，只要温度改变且两端固定，轴向也可能产生热应力。',
    opts: ['正确', '错误'], a: 0,
    ex: '两端固定使杆的轴向总应变为零，受约束的自由热应变需要由弹性应变抵消，因此可产生热应力。'
  },
  {
    id: 'bl101', ch: 1, type: 'blank', src: '1-5',
    q: '热量输运中，广义力是____，相应的广义流是____。',
    blanks: [
      { answers: ['温度梯度'], label: '广义力' },
      { answers: ['热流密度', '热通量', '热通量密度'], label: '广义流' }
    ],
    ex: String.raw`傅里叶定律 $q=-\lambda\frac{dT}{dx}$ 把热流密度 $q$ 和温度梯度联系起来。`
  },
  {
    id: 'bl102', ch: 1, type: 'blank', src: '1-6',
    q: '气凝胶制备过程中，溶胶放置一段时间后胶粒相互连接并形成连续骨架，这一步叫____；除水前所得的含水凝胶称为____。',
    blanks: [
      { answers: ['陈化', '老化'], label: '步骤' },
      { answers: ['水凝胶', '湿凝胶', '含水凝胶'], label: '除水前产物' }
    ],
    ex: '课堂笔记按溶胶、陈化、除水三步叙述。陈化形成连续网络骨架，此时凝胶里仍含水。'
  },
  {
    id: 'bl103', ch: 1, type: 'blank', src: '1-7',
    q: '激光闪射法用____使薄试样的一面突然升温，用____记录另一面的温度随时间的变化。',
    blanks: [
      { answers: ['激光脉冲', '脉冲激光'], label: '加热源' },
      { answers: ['红外探头', '红外探测器', '红外温度探头', '红外温度传感器'], label: '探测器' }
    ],
    ex: '两面分别负责吸收激光脉冲和提供温升信号，光源与探头均不接触样品。'
  },
  {
    id: 'bl104', ch: 1, type: 'blank', src: '1-8',
    q: '多孔材料的固体骨架和孔隙空气若在相同两端温差下分别传热，热阻模型中应把两支路按____连接。此时总热阻的____等于各支路热阻倒数之和。',
    blanks: [
      { answers: ['并联', '平行', '并联连接'], label: '连接方式' },
      { answers: ['倒数', '倒数值'], label: '总热阻的什么量' }
    ],
    ex: String.raw`并联支路在相同温差下同时传热，因此 $\frac{1}{R_{\mathrm{tot}}}=\sum_i\frac{1}{R_i}$。`
  },
  {
    id: 'bl105', ch: 1, type: 'blank', src: '1-10',
    q: '大气吸收较弱、红外辐射容易穿过的波段称为____。按课堂笔记的工程划分，8～14 μm 属于____（填工程波段名称）。',
    blanks: [
      { answers: ['大气窗口', '红外大气窗口', '红外窗口'], label: '透过波段' },
      { answers: ['长波红外', '长波红外波段', '长波', 'LWIR'], label: '工程分类' }
    ],
    ex: '笔记把工程长波红外列为 8～14 μm。按光谱学划分，这个范围落在 3～20 μm 的中红外内。'
  },
  {
    id: 'bl106', ch: 1, type: 'blank', src: '1-12',
    q: '各向同性材料作自由热膨胀时，面膨胀系数为线膨胀系数的____倍，体膨胀系数为线膨胀系数的____倍。',
    blanks: [
      { answers: ['2', '二', '两', '2.0'], label: '面积倍数' },
      { answers: ['3', '三', '3.0'], label: '体积倍数' }
    ],
    ex: String.raw`各向同性膨胀中，$A\propto L^2$，$V\propto L^3$，取微分后分别得到两个系数关系。`
  },
  {
    id: 'co101', ch: 1, type: 'comprehensive', src: '1-8', derivation: true,
    q: String.raw`两层平板被叠合，两层导热面积相同且热流垂直界面。材料厚度与热导率分别为 $L_1,L_2$ 和 $\lambda_1,\lambda_2$，面积为 $A$，接触热阻为 $R_c$。两外表面的温差为 $\Delta T>0$，系统已达到一维稳态，两侧无额外的热损失。① 从傅里叶定律推出各层热阻。② 推出总传热功率和界面温差。③ 其他条件相同，分析降低 $R_c$ 后功率与界面温降如何变化。`,
    steps: [
      String.raw`以从热面到冷面为正方向，记热流功率为 $\dot Q=qA$。稳态下一层的温差满足 $\dot Q=\lambda_i A\frac{\Delta T_i}{L_i}$，因此 $R_i=\frac{\Delta T_i}{\dot Q}=\frac{L_i}{\lambda_i A}$。`,
      String.raw`同一功率穿过两层和界面，温降相加：$\Delta T=\dot Q R_1+\dot Q R_c+\dot Q R_2$。故 $\dot Q=\frac{\Delta T}{R_1+R_c+R_2}$。`,
      String.raw`界面温降为 $\Delta T_c=\dot Q R_c=\Delta T\frac{R_c}{R_1+R_c+R_2}$。`,
      String.raw`固定两侧温差和两层热阻，减小 $R_c$ 会减小总热阻、增大 $\dot Q$。界面分担的温降比例 $\frac{R_c}{R_1+R_c+R_2}$ 随 $R_c$ 下降而减小，故界面温降降低。`
    ],
    pts: ['写出稳态热流功率沿串联路径相同', '由傅里叶定律得到两层热阻', '列总温差并导出功率和界面温降', '功率增大、界面温降减小']
  },
  {
    id: 'co102', ch: 1, type: 'comprehensive', src: '1-11', derivation: true,
    q: String.raw`将黑体视为热平衡的大长方体空腔。按笔记采用驻波和连续模式计数近似。① 从腔壁波节推出波矢分量的取值及模式在波矢空间所占体积。② 计入偏振，推出单位体积、单位频率的模式数。③ 用普朗克平均模能量与 $M_\nu=\frac{c}{4}u_\nu$ 写出频率谱，再用变量代换得到波长谱。`,
    steps: [
      String.raw`各方向满足 $L_j=m_j\frac{\lambda_j}{2}$，所以 $k_j=\frac{2\pi}{\lambda_j}=\frac{m_j\pi}{L_j}$。相邻点间隔是 $\frac{\pi}{L_j}$，模式点占据的波矢空间体积是 $\frac{\pi^3}{V}$。`,
      String.raw`频率不高于 $\nu$ 的模式位于半径 $k=\frac{2\pi\nu}{c}$ 的球内。按正整数驻波计数取第一卦限，再乘以两个独立偏振，$N(\nu)=2\cdot\frac{1}{8}\cdot\frac{4\pi k^3}{3}\cdot\frac{V}{\pi^3}=\frac{8\pi V\nu^3}{3c^3}$。`,
      String.raw`对 $\nu$ 求导并除以腔体体积：$\frac{1}{V}\frac{dN}{d\nu}=\frac{8\pi\nu^2}{c^3}$。频率谱能量密度由这个模式密度乘以 $\langle E\rangle=\frac{h\nu}{e^{\frac{h\nu}{k_BT}}-1}$ 得到。于是 $M_\nu=\frac{2\pi h\nu^3}{c^2}\frac{1}{e^{\frac{h\nu}{k_BT}}-1}$。`,
      String.raw`用 $\nu=\frac{c}{\lambda}$，谱密度按 $M_\lambda=M_\nu\left|\frac{d\nu}{d\lambda}\right|$ 变换，而 $\left|\frac{d\nu}{d\lambda}\right|=\frac{c}{\lambda^2}$。因此 $M_\lambda=\frac{2\pi hc^2}{\lambda^5}\frac{1}{e^{\frac{hc}{\lambda k_BT}}-1}$。`
    ],
    pts: ['驻波半波长条件和波矢格点体积', '第一卦限、双偏振和频率模式密度', '乘普朗克平均模能量并转为出射度', '正确计入频率到波长的变换因子']
  },
  {
    id: 'co103', ch: 1, type: 'comprehensive', src: '1-12', derivation: true,
    q: String.raw`一块各向同性立方体自由升温，其瞬时线膨胀系数定义为 $\alpha_L=\frac{1}{L}\frac{dL}{dT}$。① 从面积和体积对边长的关系推出面、体膨胀系数。② 说明用平均线膨胀系数 $\bar\alpha_L$ 描述一段温区时，怎样给出小温升下的相对面积和体积变化。③ 当各向同性条件不满足时，指出上述推导的哪个前提失效。`,
    steps: [
      String.raw`各方向膨胀相同，立方体仍保持几何相似。表面积 $A=6L^2$，体积 $V=L^3$。`,
      String.raw`对温度求导并分别除以 $A$ 和 $V$：$\alpha_A=\frac{1}{A}\frac{dA}{dT}=\frac{2}{L}\frac{dL}{dT}=2\alpha_L$，$\alpha_V=\frac{1}{V}\frac{dV}{dT}=\frac{3}{L}\frac{dL}{dT}=3\alpha_L$。`,
      String.raw`小热应变下，$\frac{\Delta L}{L_0}\approx\bar\alpha_L\Delta T$。只保留 $\frac{\Delta L}{L_0}$ 的一次项，$\frac{\Delta A}{A_0}\approx2\bar\alpha_L\Delta T$，$\frac{\Delta V}{V_0}\approx3\bar\alpha_L\Delta T$。`,
      '各向异性材料的三个方向可有不同的相对伸长，不能再用同一个边长及其变化率代表三个方向。'
    ],
    pts: ['说明各方向相对伸长相同', '从面积平方和体积立方推出两个微分关系', '小热应变下给出两种相对变化', '指出各向异性时单一线膨胀系数不够']
  },
  {
    id: 'co104', ch: 1, type: 'comprehensive', src: '1-13', derivation: true,
    q: String.raw`轴向均匀、线弹性的细杆两端固定，设 $\alpha_L>0$、弹性模量为 $E$，均匀冷却 $\Delta T<0$，忽略参数随温度变化，拉应力为正。① 由应变相容推出轴向热应力，判断其符号。② 若把一端解除约束，比较轴向应力和长度变化。③ 若两端仍固定，给定允许拉应力 $\sigma_{\mathrm{allow}}$，求允许的最大降温幅度。`,
    steps: [
      String.raw`自由冷却应变是 $\varepsilon_T=\alpha_L\Delta T<0$，轴向弹性应变是 $\varepsilon_e=\frac{\sigma}{E}$。`,
      String.raw`两端固定给出 $\varepsilon_e+\varepsilon_T=0$。于是 $\sigma=-E\alpha_L\Delta T>0$，即拉应力。`,
      String.raw`一端解除轴向约束后，无外部轴力，杆可自由缩短，$\sigma=0$，$\frac{\Delta L}{L_0}=\alpha_L\Delta T$。`,
      String.raw`仍固定时用 $\sigma=E\alpha_L|\Delta T|\leq\sigma_{\mathrm{allow}}$，所以 $|\Delta T|_{\max}=\frac{\sigma_{\mathrm{allow}}}{E\alpha_L}$，用于题设的均匀冷却和轴向约束。`
    ],
    pts: ['区分自由热应变与弹性应变', '用总应变为零推出冷却拉应力', '解除约束后轴向应力为零并给出自由收缩', '由允许拉应力倒推最大降温幅度']
  },
  {
    id: 'tf301', ch: 3, type: 'tf', src: '3-4',
    q: String.raw`已知电子的角动量量子数 $l=1$，它的磁量子数 $m_l$ 只能为 $-1,0,1$。`,
    opts: ['正确', '错误'], a: 0,
    ex: String.raw`$m_l$ 在 $-l$ 到 $l$ 之间取整数，$l=1$ 时共有三个取值。`
  },
  {
    id: 'tf302', ch: 3, type: 'tf', src: '3-8',
    q: '亚铁磁体和反铁磁体都有反平行排列，因此两者的磁矩都必然完全抵消。',
    opts: ['正确', '错误'], a: 1,
    ex: '课堂模型下，反铁磁体两组磁矩等大、反向并相消。亚铁磁体的两组磁矩反向但大小不同，留下净磁矩。'
  },
  {
    id: 'tf303', ch: 3, type: 'tf', src: '3-11',
    q: '在同一单晶里，沿不同晶向磁化的难易程度可以不同。',
    opts: ['正确', '错误'], a: 0,
    ex: '这就是磁晶各向异性：即使材料和样品相同，改变所选晶向也可以改变磁化的难易程度。'
  },
  {
    id: 'tf304', ch: 3, type: 'tf', src: '3-13',
    q: '在课堂给出的均匀磁化损耗模型中，电阻率越高，其他量相同时涡流损耗越大。',
    opts: ['正确', '错误'], a: 1,
    ex: String.raw`$P=\frac{\gamma^2d^2}{8\rho}\left(\frac{dM}{dt}\right)^2$。几何和磁化变化率固定时，提高电阻率 $\rho$ 会降低涡流损耗。`
  },
  {
    id: 'tf305', ch: 3, type: 'tf', src: '3-14',
    q: '改变外磁场后，磁化强度仍缓慢变化并逐渐趋稳的现象叫磁后效。',
    opts: ['正确', '错误'], a: 0,
    ex: '磁后效强调改变磁场之后磁化强度随时间继续变化。'
  },
  {
    id: 'tf306', ch: 3, type: 'tf', src: '3-19',
    q: '在自然共振对应的高频情况下，畴壁位移仍能充分跟随交变外场，且是主要磁化机制。',
    opts: ['正确', '错误'], a: 1,
    ex: '频率很高时畴壁位移跟不上外场变化，磁矩转动成为主要机制。'
  },
  {
    id: 'bl301', ch: 3, type: 'blank', src: '3-4',
    q: '电子的主壳层由____量子数标识，s、p、d、f 次壳层对应的是____量子数的不同取值。',
    blanks: [
      { answers: ['主', '主量子数', 'n'], label: '主壳层' },
      { answers: ['角动量', '角动量量子数', '角', '角量子数', '轨道角动量', '轨道角动量量子数', 'l'], label: '次壳层' }
    ],
    ex: String.raw`主量子数 $n$ 对应主壳层。角动量量子数 $l=0,1,2,3$ 依次对应 s、p、d、f。`
  },
  {
    id: 'bl302', ch: 3, type: 'blank', src: '3-6',
    q: '笔记中 Li、Na、K、Rb 的弱顺磁性由____产生，其磁化率在这一描述中近似与____无关。',
    blanks: [
      { answers: ['价电子', '金属价电子', '价层电子'], label: '微观来源' },
      { answers: ['温度', '热力学温度', 'T'], label: '近似无关的量' }
    ],
    ex: '笔记把这一类列为磁化率与温度近似无关的弱顺磁体，来源为价电子。'
  },
  {
    id: 'bl303', ch: 3, type: 'blank', src: '3-9',
    q: '磁畴结构中，形状大而长、沿易磁化方向的磁畴称为____；在样品边角帮助磁通在内部闭合的小磁畴称为____。',
    blanks: [
      { answers: ['主畴', '主磁畴'], label: '长磁畴' },
      { answers: ['副畴', '副磁畴', '闭合畴', '闭合磁畴'], label: '边角小磁畴' }
    ],
    ex: '主畴沿易磁化方向。主畴之间及样品边角的副畴可帮助磁通闭合。'
  },
  {
    id: 'bl304', ch: 3, type: 'blank', src: '3-13',
    q: '交变磁场频率很高且铁磁导体的电阻率较小时，磁场集中在样品的____，这种现象称为____。',
    blanks: [
      { answers: ['表面薄层', '表层', '表面层', '表面'], label: '磁场集中区域' },
      { answers: ['趋肤效应', '集肤效应', '皮肤效应'], label: '现象名称' }
    ],
    ex: '在笔记所述的高频、低电阻率条件下，磁场集中于导体表面薄层，内部磁场很弱。'
  },
  {
    id: 'bl305', ch: 3, type: 'blank', src: '3-14',
    q: '在复磁导率的课堂表示中，μ′对应____，μ″对应____。',
    blanks: [
      { answers: ['储能', '储存能量', '能量储存', '磁能储存', '磁能存储'], label: '实部的含义' },
      { answers: ['损耗', '能量损耗', '磁损耗', '耗能'], label: '损耗分量的含义' }
    ],
    ex: String.raw`采用 $\mu=\mu'-i\mu''$ 的符号约定，$\mu'$ 表征储能，$\mu''$ 表征损耗。`
  },
  {
    id: 'bl306', ch: 3, type: 'blank', src: '3-20',
    q: '由正向饱和沿退磁支施加反向磁场，使磁化强度归零时，对应的是____；使磁感应强度归零时，对应的是____。',
    blanks: [
      { answers: ['内禀矫顽力', '内禀磁矫顽力', '本征矫顽力'], label: '以 M=0 定义' },
      { answers: ['磁感矫顽力', '磁感应矫顽力', '磁感应强度矫顽力'], label: '以 B=0 定义' }
    ],
    ex: String.raw`两者的定义条件分别为 $M=0$ 和 $B=0$。课堂讨论的退磁曲线上，前者所需反向场的大小更大。`
  },
  {
    id: 'co301', ch: 3, type: 'comprehensive', src: '3-10', derivation: true,
    q: String.raw`一块铁磁体的平直 180° 畴壁两侧磁化强度大小都为 $M_s$，分别平行和反平行于均匀外场 $H>0$。取单位壁面积，规定 $\delta x>0$ 表示同向磁畴扩大。忽略钉扎和其他能量变化。① 写出被翻转薄层在翻转前后的外场磁位能。② 求外场能变化和推动畴壁的压强。③ 若外场反向，说明哪一磁畴扩大。`,
    steps: [
      String.raw`被翻转薄层的体积为单位面积乘 $\delta x$，其磁矩大小为 $M_s\delta x$。外场磁位能为 $E=-\mu_0 M_s\delta xH\cos\theta$。`,
      String.raw`翻转前反平行，$E_1=+\mu_0M_sH\delta x$；翻转后平行，$E_2=-\mu_0M_sH\delta x$。故 $\Delta E=E_2-E_1=-2\mu_0M_sH\delta x$。`,
      String.raw`单位面积上的外场推动功为 $P\delta x=-\Delta E$，故 $P=2\mu_0M_sH$，推动方向使同向磁畴扩大。`,
      '外场反向后，原来反平行的一侧成为同向磁畴，畴壁受驱动向相反方向移动。'
    ],
    pts: ['说明 180°、单位面积和翻转层磁矩', '正确给出翻转前后位能及能量差', '用单位面积功求压强', '外场反向后指出扩大的一侧']
  },
  {
    id: 'co302', ch: 3, type: 'comprehensive', src: '3-14', derivation: true,
    q: String.raw`某铁磁材料在线性小信号正弦稳态下，外磁场为 $H=H_me^{i\omega t}$，磁感应强度为 $B=B_me^{i(\omega t-\varphi)}$。① 由相量比推出相对复磁导率的实部和损耗分量。② 在 $0\leq\varphi\leq90^\circ$ 且幅值比固定时，比较相位滞后从 $0^\circ$ 增到 $30^\circ$ 时两分量的变化。③ 说明两分量分别表征什么。`,
    steps: [
      String.raw`令 $K=\frac{B_m}{\mu_0H_m}$，则按相对复磁导率定义 $\mu=\frac{B}{\mu_0 H}=K e^{-i\varphi}$。`,
      String.raw`用欧拉公式并与 $\mu=\mu'-i\mu''$ 比较，得到 $\mu'=K\cos\varphi$，$\mu''=K\sin\varphi$。`,
      String.raw`$\varphi=0^\circ$ 时，两量为 $K$ 和 $0$。$\varphi=30^\circ$ 时，$\mu'=\frac{\sqrt{3}}{2}K$，$\mu''=\frac{K}{2}$，所以实部下降、损耗分量升高。`,
      String.raw`$\mu'$ 表征储能，$\mu''$ 表征损耗。这里 $\mu''$ 按课堂约定为损耗分量，复数的虚部系数为 $-\mu''$。`
    ],
    pts: ['从 B 与 H 的相量比出发并包含真空磁导率', '展开相位因子得到两分量', '计算两相位下的数值系数', '对应储能和损耗并保持符号约定']
  },
  {
    id: 'co303', ch: 3, type: 'comprehensive', src: '3-13', derivation: true,
    q: String.raw`按课堂给出的均匀磁化涡流损耗关系，$P=\frac{\gamma^2d^2}{8\rho}\left(\frac{dM}{dt}\right)^2$。设 $M(t)=M_m\sin(2\pi ft)$，比较两种工况时忽略趋肤效应并固定 $\gamma$ 与 $M_m$。① 推出瞬时损耗与周期平均损耗。② 若频率加倍、厚度减半且电阻率加倍，求平均损耗变为原来的多少。`,
    steps: [
      String.raw`求导得 $\frac{dM}{dt}=2\pi f M_m\cos(2\pi ft)$。代入得 $P(t)=\frac{\gamma^2d^2(2\pi f)^2 M_m^2}{8\rho}\cos^2(2\pi ft)$。`,
      String.raw`在一整个周期上 $\cos^2(2\pi ft)$ 的平均值为 $\frac{1}{2}$，所以 $\overline P=\frac{\gamma^2d^2(2\pi f)^2 M_m^2}{16\rho}$。`,
      String.raw`在其他给定量固定时，$\overline P\propto\frac{d^2f^2}{\rho}$。改变参数后 $\frac{\overline P_2}{\overline P_1}=\left(\frac{1}{2}\right)^2\cdot2^2\cdot\frac{1}{2}=\frac{1}{2}$。`,
      '结论适用于题设中的均匀磁化近似。比较时按题意固定几何系数与磁化振幅。'
    ],
    pts: ['正确对正弦磁化强度求时间导数', '周期平均平方因子为二分之一', '得出厚度、频率、电阻率的比例关系', '三项合并得平均损耗减半并写清应用条件']
  },
  {
    id: 'co304', ch: 3, type: 'comprehensive', src: '3-20', derivation: true,
    q: String.raw`沿磁滞回线从正饱和向反向场扫描。该退磁支的 $M(H)$ 连续，且随 $H$ 降低而非增。以同一 $H$ 坐标写 $B=\mu_0(H+M)$，并给出 $M(0)=M_r>0$、在 $H=-H_M<0$ 时首次出现 $M=0$。① 判断这两个端点处 $B$ 的符号。② 推出首次 $B=0$ 的反向场幅值 $H_B$ 与 $H_M$ 的大小关系。③ 解释 $B=0$ 时是否已消除磁化。`,
    steps: [
      String.raw`在 $H=0$ 处，$M=M_r>0$，因此 $B(0)=\mu_0M_r>0$。`,
      String.raw`在 $H=-H_M$ 处，$M=0$，因此 $B(-H_M)=-\mu_0H_M<0$。`,
      String.raw`$B(H)$ 在两端点之间连续，且随 $H$ 的降低严格下降，因此零点位于 $H=-H_B\in(-H_M,0)$，即 $H_B<H_M$。`,
      String.raw`在 $B=0$ 处有 $H+M=0$，所以 $M=H_B>0$。正向磁化仍在；这时抵消的是 $H$ 与 $M$ 在 $B$ 中的贡献。`
    ],
    pts: ['两个端点代入磁状态关系并正确判断符号', '用连续退磁支定位 B=0', '区分反向场坐标与矫顽力的正幅值', '用 M=−H 指出 B=0 时仍有正磁化']
  }
];
