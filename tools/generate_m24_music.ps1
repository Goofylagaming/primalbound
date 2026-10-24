$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.IO;

public static class M24MusicGenerator {
    static readonly int[] Scale = { 0, 2, 3, 5, 7, 10, 12 };
    static double Note(int midi) { return 440.0 * Math.Pow(2.0, (midi - 69) / 12.0); }
    static double Tone(double hz, double time, double phase = 0.0) { return Math.Sin((2.0 * Math.PI * hz * time) + phase); }
    static double HashNoise(int n) { unchecked { uint x=(uint)n; x^=x<<13; x^=x>>17; x^=x<<5; return (x/(double)uint.MaxValue)*2.0-1.0; } }

    public static void Generate(string path, int mode) {
        const int rate=22050; const int bpm=100; const int beats=64;
        int frames=(int)Math.Round(beats * 60.0 / bpm * rate);
        int[] roots = mode==0 ? new[]{60,55,57,53} : mode==1 ? new[]{57,53,60,55} : new[]{50,58,53,48};
        using(var stream=File.Create(path)) using(var writer=new BinaryWriter(stream)) {
            writer.Write(System.Text.Encoding.ASCII.GetBytes("RIFF")); writer.Write(36+frames*2); writer.Write(System.Text.Encoding.ASCII.GetBytes("WAVE"));
            writer.Write(System.Text.Encoding.ASCII.GetBytes("fmt ")); writer.Write(16); writer.Write((short)1); writer.Write((short)1);
            writer.Write(rate); writer.Write(rate*2); writer.Write((short)2); writer.Write((short)16);
            writer.Write(System.Text.Encoding.ASCII.GetBytes("data")); writer.Write(frames*2);
            for(int i=0;i<frames;i++) {
                double t=(double)i/rate; double beat=t*bpm/60.0; int bar=(int)Math.Floor(beat/4.0); int chord=roots[bar%4];
                int chordThird=mode==2?3:4; double pad=(Tone(Note(chord-12),t)*0.12 + Tone(Note(chord),t)*0.09 + Tone(Note(chord+chordThird),t,0.4)*0.075 + Tone(Note(chord+7),t,0.9)*0.07);
                pad*=0.78+0.22*Math.Sin(2*Math.PI*t/7.5);
                double eighth=beat*2.0; int step=(int)Math.Floor(eighth); double local=(eighth-step)*0.5*60.0/bpm;
                int scaleIndex=(step + (bar%2)*2 + mode*3)%7; int melody=chord+12+Scale[scaleIndex];
                double pluck=Tone(Note(melody),t)*Math.Exp(-local*7.0)*(mode==2?0.12:0.18);
                double bass=Tone(Note(chord-24),t,0.3)*(mode==2?0.14:0.10);
                double rhythm=0.0;
                if(mode==1) {
                    int pulse=(int)Math.Floor(beat*2.0); double p=(beat*2.0)-pulse;
                    if(p<0.08)rhythm+=Tone(92.0-32.0*p*12.0,t)*Math.Exp(-p*32.0)*0.13;
                    if(pulse%4==2 && p<0.04)rhythm+=HashNoise(i*7)*Math.Exp(-p*65.0)*0.035;
                }
                if(mode==2) {
                    int whole=(int)Math.Floor(beat); double p=beat-whole;
                    if(p<0.11)rhythm+=Tone(58.0-18.0*p*8.0,t)*Math.Exp(-p*24.0)*0.24;
                    if(whole%4==1 || whole%4==3)rhythm+=HashNoise(i*3)*Math.Exp(-p*13.0)*0.045;
                    rhythm+=Tone(Note(chord+24+Scale[(int)(beat*2)%7]),t)*0.045;
                }
                if(mode==0) {
                    double shimmer=Tone(Note(chord+24),t,0.2)*0.018*Math.Sin(t*2.2);
                    pluck+=shimmer;
                }
                double fadeIn=Math.Min(1.0,t/0.24); double fadeOut=Math.Min(1.0,(frames/(double)rate-t)/0.38);
                double sample=(pad+pluck+bass+rhythm)*fadeIn*fadeOut*0.72;
                short value=(short)Math.Max(short.MinValue,Math.Min(short.MaxValue,Math.Round(Math.Max(-1.0,Math.Min(1.0,sample))*32767.0)));
                writer.Write(value);
            }
        }
    }
}
'@
$assetDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'assets\music'
New-Item -ItemType Directory -Force -Path $assetDir | Out-Null
[M24MusicGenerator]::Generate((Join-Path $assetDir 'm24_sanctuary.wav'), 0)
[M24MusicGenerator]::Generate((Join-Path $assetDir 'm24_exploration.wav'), 1)
[M24MusicGenerator]::Generate((Join-Path $assetDir 'm24_combat.wav'), 2)
Get-ChildItem $assetDir -Filter 'm24_*.wav' | Select-Object Name, Length
