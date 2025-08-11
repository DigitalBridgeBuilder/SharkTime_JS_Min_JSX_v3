
import { useEffect, useState } from "react";
import { SPOTS } from "../lib/spots";
import { groupByDateET, dateKeyDashET, todayKeyET, addDaysKeyET } from "../lib/utils";

export default function Calendar(){
  const [spotId,setSpotId]=useState("palm");
  const active = SPOTS.find(s=>s.id===spotId) || SPOTS[0];
  const [rows,setRows]=useState([]);

  const load = async ()=>{
    if(!active.noaaStation){ setRows([]); return; }
    const b = todayKeyET();
    const e = addDaysKeyET(new Date(), 15);

    const [tidesRes, wxRes] = await Promise.all([
      fetch(`/api/noaa?station=${active.noaaStation}&begin=${b}&end=${e}`, { cache:"no-store" }),
      fetch(`/api/weather?lat=${active.lat}&lon=${active.lon}&daily=1`, { cache:"no-store" })
    ]);
    const tides = await tidesRes.json();
    const wx = await wxRes.json();

    const tideBy = groupByDateET((tides.predictions||[]));
    const map = {};

    if(wx?.daily?.time?.length){
      wx.daily.time.forEach((key,idx)=>{
        map[key] = {
          date: new Date(key + "T12:00:00").toLocaleDateString(),
          highs: [], lows: [],
          tmax: Math.round(wx.daily.temperature_2m_max?.[idx] ?? 0),
          tmin: Math.round(wx.daily.temperature_2m_min?.[idx] ?? 0),
          rainMax: Math.round(wx.daily.precipitation_probability_max?.[idx] ?? 0),
          windMax: Math.round(wx.daily.wind_speed_10m_max?.[idx] ?? 0)
        };
      });
    }

    Object.keys(tideBy).forEach(k=>{
      const base = map[k] || {date:new Date(k + "T12:00:00").toLocaleDateString(), highs:[], lows:[]};
      map[k] = {...base, highs: tideBy[k].H, lows: tideBy[k].L};
    });

    const days = [];
    let cur = new Date();
    for(let d=0; d<16; d++){
      const key = dateKeyDashET(cur);
      days.push(key);
      cur = new Date(cur.getTime()+86400000);
    }

    setRows(days.map(k=> map[k] || {date:new Date(k + "T12:00:00").toLocaleDateString(), highs:[], lows:[]}));
  };

  useEffect(()=>{ load(); },[spotId]);

  return <>
    <div className="card">
      <div className="small">Spot</div>
      <select value={spotId} onChange={(e)=>setSpotId(e.target.value)}>
        {SPOTS.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
      </select>
    </div>
    <div className="card">
      <h3>Tides and 16 day Forecast from today</h3>
      <table className="table">
        <thead><tr><th>Date</th><th>Highs</th><th>Lows</th><th>Hi or Lo</th><th>Wind max</th><th>Rain max</th></tr></thead>
        <tbody>
        {rows.length===0 ? <tr><td colSpan={6}>Loading...</td></tr> :
          rows.map((d,i)=><tr key={i}>
            <td>{d.date}</td>
            <td>{d.highs?.join(", ")||"-"}</td>
            <td>{d.lows?.join(", ")||"-"}</td>
            <td>{(d.tmax!==undefined&&d.tmin!==undefined)?`${d.tmax}°/${d.tmin}°`:"-"}</td>
            <td>{(d.windMax!==undefined)?`${d.windMax} mph`:"-"}</td>
            <td>{(d.rainMax!==undefined)?`${d.rainMax}%`:"-"}</td>
          </tr>)
        }
        </tbody>
      </table>
    </div>
  </>;
}
