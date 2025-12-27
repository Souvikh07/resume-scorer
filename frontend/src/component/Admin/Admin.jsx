import React, { useState, useEffect } from "react";
import styles from "./Admin.module.css";
import { Skeleton } from "@mui/material";
import WithAuthHOC from "../../utils/HOC/withAuthHOC";
import axios from "../../utils/axios";

const Admin = () => {
  const [data, setData] = useState([]);
  const [loader, setLoader] = useState(false);

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        setLoader(true);
        const res = await axios.get("/api/resume/get");
        setData(res.data.resumes);
      } catch (err) {
        console.log(err);
      } finally {
        setLoader(false);
      }
    };

    fetchAllData();
  }, []);

  return (
    <div className={styles.Admin}>
      <div className={styles.AdminBlock}>
        {loader && (
          <>
            <Skeleton
              variant="rectangular"
              width={266}
              height={400}
              sx={{ borderRadius: "20px" }}
            />
            <Skeleton
              variant="rectangular"
              width={266}
              height={400}
              sx={{ borderRadius: "20px" }}
            />
            <Skeleton
              variant="rectangular"
              width={266}
              height={400}
              sx={{ borderRadius: "20px" }}
            />
          </>
        )}
{data.map((item, index) => (
  <div className={styles.AdminCard} key={index}>
    <h2>{item?.user?.name}</h2>
    <p style={{ color: "blue" }}>{item?.user?.email}</p>
    <h3>Score : {item?.score}%</h3>
    <p>{item?.feedback}</p>
  </div>
))}


      </div>
    </div>
  );
};

export default WithAuthHOC(Admin);
