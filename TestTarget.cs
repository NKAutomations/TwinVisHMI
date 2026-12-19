// Isolated in-memory ADS fixture. Only the dynamically assigned port is used.
using System;
using System.IO;
using System.Text;
using TwinCAT.Ads;
using TwinCAT.Ads.Server;
class TestTarget : TcAdsServer {
    byte[] symbol;
    short sample=17;
    byte rev=1;
    public TestTarget() : base("TwinVisFixture") {
        var stream=new MemoryStream();
        var w=new BinaryWriter(stream);
        string name="Fixture.Sample",type="INT";
        w.Write(33+name.Length+type.Length);
        w.Write(0x4020);w.Write(24);w.Write(2);w.Write(2);w.Write(0);
        w.Write((short)name.Length);w.Write((short)type.Length);w.Write((short)0);
        w.Write(Encoding.ASCII.GetBytes(name+"\0"+type+"\0\0"));
        symbol=stream.ToArray();
    }
    public override void AdsReadStateInd(AmsAddress a,uint id){AdsReadStateRes(a,id,0,AdsState.Run,0);}
    public override void AdsReadInd(AmsAddress a,uint id,uint g,uint o,uint n){
        byte[] b=g==0xf008?new byte[]{rev}:g==0xf00c?new byte[]{1,0,0,0,(byte)symbol.Length,0,0,0}:symbol;
        AdsReadRes(a,id,0,(uint)b.Length,b);
    }
    public override void AdsReadWriteInd(AmsAddress a,uint id,uint g,uint o,uint n,uint l,byte[] input){
        byte[] b=g==0xf009?symbol:g==0xf003?BitConverter.GetBytes(77):new byte[]{0,0,0,0,(byte)sample,(byte)(sample>>8)};
        AdsReadWriteRes(a,id,0,(uint)b.Length,b);
    }
    public override void AdsWriteInd(AmsAddress a,uint id,uint g,uint o,uint n,byte[] input){
        if(g==0xf005 && o==77 && n==2)sample=BitConverter.ToInt16(input,0);
        AdsWriteRes(a,id,0);
    }
    static void Main(){
        var s=new TestTarget();
        s.Connect();
        try {
            Console.WriteLine(s.Address.ToString());
            while(Console.ReadLine()=="reload"){s.rev++;Console.WriteLine("OK");}
        } finally {s.Disconnect();}
    }
}
