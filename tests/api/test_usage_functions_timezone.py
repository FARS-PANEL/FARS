"""
Comprehensive timezone filtering tests for usage statistics functions.

Tests verify that the UTC conversion fix correctly filters records by timezone-aware start/end dates.
This includes strict testing with multiple data rows, edge cases for each period, and expected responses.
"""

from datetime import UTC, datetime, timedelta, timezone
from uuid import uuid4

import pytest
from sqlalchemy import select

from app.db.crud.admin import get_admin_usages
from app.db.crud.node import get_nodes_outbound_usage, get_nodes_usage
from app.db.crud.user import get_all_users_usages, get_user_count_metric_stats, get_user_usages
from app.db.models import (
    Admin,
    CoreConfig,
    Node,
    NodeOutboundUsage,
    NodeUsage,
    NodeUserUsage,
    User,
    UserStatus,
)
from app.models.proxy import ProxyTable
from app.models.stats import (
    NodeOutboundUsageStatsList,
    NodeUsageStatsList,
    Period,
    UserCountMetric,
    UserCountMetricStatsList,
    UserUsageStatsList,
)
from tests.api import TestSession


async def setup_test_data(session, test_suffix=""):
    """Create admin, user, and node for tests within an existing session.

    Args:
        session: SQLAlchemy async session
        test_suffix: Optional suffix to make usernames unique across tests
    """

    unique_id = str(uuid4())[:8]
    if test_suffix:
        unique_id = f"{test_suffix}_{unique_id}"

    admin = Admin(username=f"admin_{unique_id}", hashed_password="secret", role_id=3)
    session.add(admin)
    await session.flush()

    user = User(username=f"user_{unique_id}", admin_id=admin.id, proxy_settings=ProxyTable().dict(no_obj=True))
    session.add(user)
    await session.flush()

    node = Node(
        name=f"node_{unique_id}",
        address="127.0.0.1",
        port=8080,
        api_port=62051,
        server_ca="ca",
        api_key="key",
        core_config_id=None,
    )
    session.add(node)
    await session.flush()
    await session.commit()
    await session.refresh(admin)
    await session.refresh(user)
    await session.refresh(node)

    return admin.id, user.id, node.id


class TestGetNodesUsageTimezone:
    """Test get_nodes_usage with timezone-aware filtering."""

    @pytest.mark.asyncio
    async def test_timezone_filtering_tehran_hour_strict(self):
        """
        Strict test: Tehran timezone with multiple data rows.

        Verifies that:
        - Data BEFORE requested start is excluded
        - Data AFTER requested end is excluded
        - Only data within range is returned
        - Period grouping works correctly in Tehran timezone
        """
        async with TestSession() as session:
            _admin_id, _user_id, node_id = await setup_test_data(session)





            timestamps_utc = [
                datetime(2026, 2, 9, 19, 45, 0, tzinfo=UTC),
                datetime(2026, 2, 9, 20, 0, 0, tzinfo=UTC),
                datetime(2026, 2, 9, 20, 15, 0, tzinfo=UTC),
                datetime(2026, 2, 9, 20, 30, 0, tzinfo=UTC),
                datetime(2026, 2, 9, 20, 45, 0, tzinfo=UTC),
                datetime(2026, 2, 9, 21, 0, 0, tzinfo=UTC),
                datetime(2026, 2, 9, 21, 30, 0, tzinfo=UTC),
                datetime(2026, 2, 9, 22, 30, 0, tzinfo=UTC),
                datetime(2026, 2, 9, 23, 15, 0, tzinfo=UTC),
                datetime(2026, 2, 10, 0, 0, 0, tzinfo=UTC),
            ]

            for idx, ts in enumerate(timestamps_utc):
                record = NodeUsage(
                    created_at=ts,
                    node_id=node_id,
                    uplink=1000000 + idx,
                    downlink=10000000 + idx,
                )
                session.add(record)
            await session.commit()


            tehran_tz = timezone(timedelta(hours=3, minutes=30))
            start = datetime(2026, 2, 10, 0, 0, 0, tzinfo=tehran_tz)
            end = datetime(2026, 2, 10, 3, 0, 0, tzinfo=tehran_tz)

            result = await get_nodes_usage(
                session,
                start=start,
                end=end,
                period=Period.hour,
                node_id=node_id,
            )


            assert isinstance(result, NodeUsageStatsList)
            assert result.stats is not None
            assert node_id in result.stats, f"Node {node_id} not in stats"

            stats = result.stats[node_id]


            assert len(stats) == 3, f"Expected 3 periods, got {len(stats)}"





            expected_hour1_uplink = 1000003 + 1000004 + 1000005
            expected_hour1_downlink = 10000003 + 10000004 + 10000005
            expected_hour2_uplink = 1000006
            expected_hour2_downlink = 10000006
            expected_hour3_uplink = 1000007 + 1000008
            expected_hour3_downlink = 10000007 + 10000008

            expected_values = [
                (expected_hour1_uplink, expected_hour1_downlink),
                (expected_hour2_uplink, expected_hour2_downlink),
                (expected_hour3_uplink, expected_hour3_downlink),
            ]


            for i, stat in enumerate(stats):
                assert stat.period_start >= start, (
                    f"Period {i}: period_start {stat.period_start} is before start {start}"
                )
                assert stat.period_start < end, f"Period {i}: period_start {stat.period_start} is at or after end {end}"


                expected_uplink, expected_downlink = expected_values[i]
                assert stat.uplink == expected_uplink, (
                    f"Period {i}: Expected uplink={expected_uplink}, got {stat.uplink}"
                )
                assert stat.downlink == expected_downlink, (
                    f"Period {i}: Expected downlink={expected_downlink}, got {stat.downlink}"
                )


            for i in range(len(stats) - 1):
                assert stats[i].period_start < stats[i + 1].period_start

    @pytest.mark.asyncio
    async def test_timezone_filtering_negative_offset_new_york_strict(self):
        """
        Strict test: New York timezone (UTC-05:00) with multiple data rows.

        Verifies correct filtering with negative timezone offset.
        """
        async with TestSession() as session:
            _admin_id, _user_id, node_id = await setup_test_data(session)



            timestamps_utc = [
                datetime(2026, 3, 10, 4, 0, 0, tzinfo=UTC),
                datetime(2026, 3, 10, 4, 30, 0, tzinfo=UTC),
                datetime(2026, 3, 10, 5, 15, 0, tzinfo=UTC),
                datetime(2026, 3, 10, 6, 15, 0, tzinfo=UTC),
                datetime(2026, 3, 10, 7, 15, 0, tzinfo=UTC),
                datetime(2026, 3, 10, 8, 0, 0, tzinfo=UTC),
                datetime(2026, 3, 10, 8, 30, 0, tzinfo=UTC),
                datetime(2026, 3, 10, 9, 0, 0, tzinfo=UTC),
            ]

            for ts in timestamps_utc:
                record = NodeUsage(created_at=ts, node_id=node_id, uplink=1000000, downlink=10000000)
                session.add(record)
            await session.commit()

            ny_tz = timezone(timedelta(hours=-5))
            start = datetime(2026, 3, 10, 0, 0, 0, tzinfo=ny_tz)
            end = datetime(2026, 3, 10, 3, 0, 0, tzinfo=ny_tz)

            result = await get_nodes_usage(
                session,
                start=start,
                end=end,
                period=Period.hour,
                node_id=node_id,
            )

            assert result.stats is not None
            assert node_id in result.stats
            stats = result.stats[node_id]


            assert len(stats) == 3, f"Expected 3 periods, got {len(stats)}"




            expected_uplink_sum = 3 * 1000000
            expected_downlink_sum = 3 * 10000000


            total_uplink = sum(s.uplink for s in stats)
            total_downlink = sum(s.downlink for s in stats)

            for stat in stats:
                assert stat.period_start >= start, f"Period {stat.period_start} is before start {start}"

                assert stat.uplink > 0, f"Uplink should be > 0, got {stat.uplink}"
                assert stat.downlink > 0, f"Downlink should be > 0, got {stat.downlink}"


            assert total_uplink == expected_uplink_sum, (
                f"Expected total_uplink={expected_uplink_sum}, got {total_uplink}"
            )
            assert total_downlink == expected_downlink_sum, (
                f"Expected total_downlink={expected_downlink_sum}, got {total_downlink}"
            )

    @pytest.mark.asyncio
    async def test_day_period_does_not_include_previous_day_tehran(self):
        """
        Regression test for extra first day bucket.

        For a Tehran (+03:30) day range starting at 2026-02-04 00:00:00+03:30,
        the response must start from 2026-02-04, not 2026-02-03.
        """
        async with TestSession() as session:
            _admin_id, _user_id, node_id = await setup_test_data(session)

            tehran_tz = timezone(timedelta(hours=3, minutes=30))
            start = datetime(2026, 4, 4, 0, 0, 0, tzinfo=tehran_tz)
            end = datetime(2026, 4, 10, 23, 59, 59, tzinfo=tehran_tz)

            local_timestamps = [
                datetime(2026, 4, 3, 12, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 4, 4, 12, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 4, 5, 12, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 4, 6, 12, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 4, 7, 12, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 4, 8, 12, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 4, 9, 12, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 4, 10, 12, 0, 0, tzinfo=tehran_tz),
            ]

            for idx, ts_local in enumerate(local_timestamps):
                session.add(
                    NodeUsage(
                        created_at=ts_local.astimezone(UTC),
                        node_id=node_id,
                        uplink=1000 + idx,
                        downlink=2000 + idx,
                    )
                )
            await session.commit()

            result = await get_nodes_usage(
                session,
                start=start,
                end=end,
                period=Period.day,
                node_id=node_id,
            )

            stats = result.stats[node_id]
            assert len(stats) == 7, f"Expected 7 day buckets, got {len(stats)}"
            assert stats[0].period_start == datetime(2026, 4, 4, 0, 0, 0, tzinfo=tehran_tz)
            for stat in stats:
                assert stat.period_start >= start
                assert stat.period_start < end

    @pytest.mark.asyncio
    async def test_hour_period_excludes_partial_first_bucket(self):
        """
        Regression test for extra first hour bucket when start is not hour-aligned.
        """
        async with TestSession() as session:
            _admin_id, _user_id, node_id = await setup_test_data(session)

            tehran_tz = timezone(timedelta(hours=3, minutes=30))
            start = datetime(2026, 5, 9, 14, 2, 37, tzinfo=tehran_tz)
            end = datetime(2026, 5, 9, 18, 0, 0, tzinfo=tehran_tz)

            local_timestamps = [
                datetime(2026, 5, 9, 14, 10, 0, tzinfo=tehran_tz),
                datetime(2026, 5, 9, 15, 10, 0, tzinfo=tehran_tz),
                datetime(2026, 5, 9, 16, 10, 0, tzinfo=tehran_tz),
            ]

            for idx, ts_local in enumerate(local_timestamps):
                session.add(
                    NodeUsage(
                        created_at=ts_local.astimezone(UTC),
                        node_id=node_id,
                        uplink=10000 + idx,
                        downlink=20000 + idx,
                    )
                )
            await session.commit()

            result = await get_nodes_usage(
                session,
                start=start,
                end=end,
                period=Period.hour,
                node_id=node_id,
            )

            stats = result.stats[node_id]
            period_starts = [s.period_start for s in stats]

            assert period_starts == [
                datetime(2026, 5, 9, 15, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 5, 9, 16, 0, 0, tzinfo=tehran_tz),
            ], f"Unexpected hour buckets: {period_starts}"

    @pytest.mark.asyncio
    @pytest.mark.parametrize("period", [Period.hour, Period.day])
    async def test_timezone_filtering_no_early_data(self, period):
        """
        Strict test: Validate that data BEFORE start date is excluded.

        This is the core bug fix validation: ensure no data from before the
        requested start time is included in the response.
        """
        async with TestSession() as session:
            _admin_id, _user_id, node_id = await setup_test_data(session)


            start_utc = datetime(2026, 6, 10, 0, 0, 0, tzinfo=UTC)
            end_utc = datetime(2026, 6, 11, 0, 0, 0, tzinfo=UTC)


            before_timestamps = [
                datetime(2026, 6, 9, 20, 0, 0, tzinfo=UTC),
                datetime(2026, 6, 9, 22, 0, 0, tzinfo=UTC),
            ]


            in_range_timestamps = [
                datetime(2026, 6, 10, 6, 0, 0, tzinfo=UTC),
                datetime(2026, 6, 10, 12, 0, 0, tzinfo=UTC),
                datetime(2026, 6, 10, 18, 0, 0, tzinfo=UTC),
            ]

            all_timestamps = before_timestamps + in_range_timestamps
            for idx, ts in enumerate(all_timestamps):
                record = NodeUsage(created_at=ts, node_id=node_id, uplink=1000000 + idx, downlink=10000000 + idx)
                session.add(record)
            await session.commit()

            result = await get_nodes_usage(
                session,
                start=start_utc,
                end=end_utc,
                period=period,
                node_id=node_id,
            )

            assert result.stats is not None
            assert node_id in result.stats
            stats = result.stats[node_id]


            in_range_uplinks = [1000002 + idx for idx in range(3)]
            in_range_downlinks = [10000002 + idx for idx in range(3)]
            expected_uplink_sum = sum(in_range_uplinks)
            expected_downlink_sum = sum(in_range_downlinks)

            total_uplink = 0
            total_downlink = 0


            for stat in stats:
                assert stat.period_start >= start_utc, (
                    f"BUG: Got data from before start! period_start {stat.period_start} < start {start_utc}"
                )


                assert stat.uplink > 0, f"Uplink should be > 0, got {stat.uplink}"
                assert stat.downlink > 0, f"Downlink should be > 0, got {stat.downlink}"



                assert stat.uplink != 1000000, "ERROR: Got pre-range record with uplink=1000000"
                assert stat.uplink != 1000001, "ERROR: Got pre-range record with uplink=1000001"

                total_uplink += stat.uplink
                total_downlink += stat.downlink


            assert total_uplink == expected_uplink_sum, (
                f"Expected total_uplink={expected_uplink_sum}, got {total_uplink}"
            )
            assert total_downlink == expected_downlink_sum, (
                f"Expected total_downlink={expected_downlink_sum}, got {total_downlink}"
            )


class TestGetUserUsagesTimezone:
    """Test get_user_usages with timezone-aware filtering."""

    @pytest.mark.asyncio
    async def test_user_usages_timezone_filtering_strict(self):
        """
        Strict test: Multiple data rows with Tehran timezone.

        Verifies correct filtering for user usage statistics.
        """
        async with TestSession() as session:
            _admin_id, user_id, node_id = await setup_test_data(session)


            timestamps_utc = [
                datetime(2026, 7, 9, 20, 0, 0, tzinfo=UTC),
                datetime(2026, 7, 9, 20, 15, 0, tzinfo=UTC),
                datetime(2026, 7, 9, 20, 30, 0, tzinfo=UTC),
                datetime(2026, 7, 9, 20, 45, 0, tzinfo=UTC),
                datetime(2026, 7, 9, 21, 30, 0, tzinfo=UTC),
                datetime(2026, 7, 9, 22, 15, 0, tzinfo=UTC),
                datetime(2026, 7, 9, 23, 15, 0, tzinfo=UTC),
                datetime(2026, 7, 10, 0, 0, 0, tzinfo=UTC),
            ]

            for ts in timestamps_utc:
                record = NodeUserUsage(
                    created_at=ts,
                    user_id=user_id,
                    node_id=node_id,
                    used_traffic=5000000,
                )
                session.add(record)
            await session.commit()

            tehran_tz = timezone(timedelta(hours=3, minutes=30))
            start = datetime(2026, 7, 10, 0, 0, 0, tzinfo=tehran_tz)
            end = datetime(2026, 7, 10, 3, 0, 0, tzinfo=tehran_tz)

            result = await get_user_usages(
                session,
                user_id=user_id,
                start=start,
                end=end,
                period=Period.hour,
            )

            assert isinstance(result, UserUsageStatsList)
            assert result.stats is not None
            assert -1 in result.stats
            stats = result.stats[-1]


            assert len(stats) == 3, f"Expected 3 periods, got {len(stats)}"



            expected_bucket_totals = [10000000, 10000000, 5000000]
            expected_total_traffic = sum(expected_bucket_totals)

            total_traffic = 0


            for i, stat in enumerate(stats):
                assert stat.period_start >= start
                assert stat.period_start < end


                assert stat.total_traffic == expected_bucket_totals[i], (
                    f"Period {i}: expected total_traffic={expected_bucket_totals[i]}, got {stat.total_traffic}"
                )
                total_traffic += stat.total_traffic


            assert total_traffic == expected_total_traffic, (
                f"Expected total_traffic={expected_total_traffic}, got {total_traffic}"
            )

    @pytest.mark.asyncio
    @pytest.mark.parametrize("period", [Period.hour, Period.day, Period.month])
    async def test_user_usages_multiple_periods_strict(self, period):
        """
        Strict test: Multiple periods with proper data distribution.
        """
        async with TestSession() as session:
            _admin_id, user_id, node_id = await setup_test_data(session)


            start_utc = datetime(2026, 8, 1, 0, 0, 0, tzinfo=UTC)
            end_utc = datetime(2026, 11, 1, 0, 0, 0, tzinfo=UTC)


            current = start_utc
            while current < end_utc:
                record = NodeUserUsage(
                    created_at=current,
                    user_id=user_id,
                    node_id=node_id,
                    used_traffic=5000000,
                )
                session.add(record)
                current += timedelta(days=5)
            await session.commit()

            result = await get_user_usages(
                session,
                user_id=user_id,
                start=start_utc,
                end=end_utc,
                period=period,
            )

            assert result.stats is not None
            assert -1 in result.stats
            stats = result.stats[-1]




            total_traffic = 0


            for stat in stats:
                assert stat.period_start >= start_utc
                assert stat.period_start < end_utc


                assert stat.total_traffic > 0, "Total traffic should be > 0"

                assert stat.total_traffic % 5000000 == 0, f"Traffic {stat.total_traffic} is not a multiple of 5000000"
                total_traffic += stat.total_traffic



            assert total_traffic > 0, "Should have non-zero total traffic"
            assert total_traffic % 5000000 == 0, "Total traffic must be multiple of 5000000"


class TestGetAllUsersUsagesTimezone:
    """Test get_all_users_usages with timezone-aware filtering."""

    @pytest.mark.asyncio
    async def test_all_users_usages_timezone_filtering_strict(self):
        """
        Strict test: Validate timezone filtering for all users aggregation.
        """
        async with TestSession() as session:
            admin_id, user_id, node_id = await setup_test_data(session)


            before_timestamps = [
                datetime(2026, 9, 9, 20, 0, 0, tzinfo=UTC),
                datetime(2026, 9, 9, 20, 30, 0, tzinfo=UTC),
            ]

            in_range_timestamps = [
                datetime(2026, 9, 9, 20, 45, 0, tzinfo=UTC),
                datetime(2026, 9, 9, 21, 30, 0, tzinfo=UTC),
                datetime(2026, 9, 9, 22, 15, 0, tzinfo=UTC),
            ]

            all_timestamps = before_timestamps + in_range_timestamps
            for ts in all_timestamps:
                record = NodeUserUsage(
                    created_at=ts,
                    user_id=user_id,
                    node_id=node_id,
                    used_traffic=5000000,
                )
                session.add(record)
            await session.commit()

            tehran_tz = timezone(timedelta(hours=3, minutes=30))
            start = datetime(2026, 9, 10, 0, 0, 0, tzinfo=tehran_tz)
            end = datetime(2026, 9, 10, 3, 0, 0, tzinfo=tehran_tz)

            result = await get_all_users_usages(
                session,
                admins=[(await session.execute(select(Admin.username).where(Admin.id == admin_id))).scalar_one()],
                start=start,
                end=end,
                period=Period.hour,
            )

            assert result.stats is not None


            expected_total_traffic = 4 * 5000000

            total_traffic = 0



            for user_stats in result.stats.values():

                if isinstance(user_stats, dict):
                    for stats_list in user_stats.values():
                        for stat in stats_list:
                            assert stat.period_start >= start, (
                                f"BUG: Got data from before start! period_start {stat.period_start} < start {start}"
                            )

                            assert stat.total_traffic > 0, f"Traffic should be > 0, got {stat.total_traffic}"
                            total_traffic += stat.total_traffic
                elif isinstance(user_stats, list):
                    for stat in user_stats:
                        assert stat.period_start >= start, (
                            f"BUG: Got data from before start! period_start {stat.period_start} < start {start}"
                        )

                        assert stat.total_traffic > 0, f"Traffic should be > 0, got {stat.total_traffic}"
                        total_traffic += stat.total_traffic


            assert total_traffic == expected_total_traffic, (
                f"Expected total_traffic={expected_total_traffic}, got {total_traffic}"
            )

    @pytest.mark.asyncio
    async def test_all_users_usages_group_by_admin_and_core_filter(self):
        """
        Grouping by admin keys stats by admin id, and core_id only counts nodes of that core.
        """
        async with TestSession() as session:
            first_admin_id, first_user_id, core_node_id = await setup_test_data(session, "first")
            second_admin_id, second_user_id, other_node_id = await setup_test_data(session, "second")

            core = CoreConfig(name=f"core_{uuid4().hex[:8]}", config={})
            session.add(core)
            await session.flush()
            core_id = core.id
            core_node = await session.get(Node, core_node_id)
            core_node.core_config_id = core_id
            await session.commit()

            ts = datetime(2026, 9, 9, 21, 30, 0, tzinfo=UTC)
            records = [
                (first_user_id, core_node_id, 1000),
                (first_user_id, other_node_id, 200),
                (second_user_id, core_node_id, 30),
                (second_user_id, other_node_id, 4),
            ]
            for user_id, node_id, used_traffic in records:
                session.add(NodeUserUsage(created_at=ts, user_id=user_id, node_id=node_id, used_traffic=used_traffic))
            await session.commit()

            admin_usernames = list(
                (
                    await session.execute(select(Admin.username).where(Admin.id.in_([first_admin_id, second_admin_id])))
                ).scalars()
            )
            tehran_tz = timezone(timedelta(hours=3, minutes=30))
            start = datetime(2026, 9, 10, 0, 0, 0, tzinfo=tehran_tz)
            end = datetime(2026, 9, 10, 3, 0, 0, tzinfo=tehran_tz)

            result = await get_all_users_usages(
                session,
                admins=admin_usernames,
                start=start,
                end=end,
                period=Period.hour,
                group_by_admin=True,
            )

            assert set(result.stats.keys()) == {first_admin_id, second_admin_id}
            assert sum(stat.total_traffic for stat in result.stats[first_admin_id]) == 1200
            assert sum(stat.total_traffic for stat in result.stats[second_admin_id]) == 34

            core_result = await get_all_users_usages(
                session,
                admins=admin_usernames,
                start=start,
                end=end,
                period=Period.hour,
                core_id=core_id,
                group_by_admin=True,
            )

            assert sum(stat.total_traffic for stat in core_result.stats[first_admin_id]) == 1000
            assert sum(stat.total_traffic for stat in core_result.stats[second_admin_id]) == 30


class TestGetAdminUsagesTimezone:
    """Test get_admin_usages with timezone-aware filtering."""

    @pytest.mark.asyncio
    async def test_admin_usages_timezone_filtering_strict(self):
        """
        Strict test: Admin-level aggregation with multiple users and data rows.
        """
        async with TestSession() as session:
            admin_id, user_id, node_id = await setup_test_data(session)


            from uuid import uuid4

            unique_id = str(uuid4())[:8]
            user2 = User(
                username=f"user2_{unique_id}", admin_id=admin_id, proxy_settings=ProxyTable().dict(no_obj=True)
            )
            session.add(user2)
            await session.flush()


            timestamps_utc = [
                datetime(2026, 10, 9, 20, 0, 0, tzinfo=UTC),
                datetime(2026, 10, 9, 20, 15, 0, tzinfo=UTC),
                datetime(2026, 10, 9, 20, 30, 0, tzinfo=UTC),
                datetime(2026, 10, 9, 20, 45, 0, tzinfo=UTC),
                datetime(2026, 10, 9, 21, 30, 0, tzinfo=UTC),
                datetime(2026, 10, 9, 22, 15, 0, tzinfo=UTC),
                datetime(2026, 10, 9, 23, 15, 0, tzinfo=UTC),
                datetime(2026, 10, 10, 0, 0, 0, tzinfo=UTC),
            ]

            for ts in timestamps_utc:

                record1 = NodeUserUsage(
                    created_at=ts,
                    user_id=user_id,
                    node_id=node_id,
                    used_traffic=5000000,
                )
                session.add(record1)


                record2 = NodeUserUsage(
                    created_at=ts,
                    user_id=user2.id,
                    node_id=node_id,
                    used_traffic=3000000,
                )
                session.add(record2)
            await session.commit()

            tehran_tz = timezone(timedelta(hours=3, minutes=30))
            start = datetime(2026, 10, 10, 0, 0, 0, tzinfo=tehran_tz)
            end = datetime(2026, 10, 10, 3, 0, 0, tzinfo=tehran_tz)

            result = await get_admin_usages(
                session,
                admin_id=admin_id,
                start=start,
                end=end,
                period=Period.hour,
            )

            assert result.stats is not None
            assert -1 in result.stats
            stats = result.stats[-1]


            assert len(stats) == 3, f"Expected 3 periods, got {len(stats)}"





            expected_bucket_totals = [16000000, 16000000, 8000000]
            expected_total_traffic = sum(expected_bucket_totals)
            total_traffic = 0


            for i, stat in enumerate(stats):
                assert stat.period_start >= start
                assert stat.period_start < end


                assert stat.total_traffic == expected_bucket_totals[i], (
                    f"Period {i}: expected total_traffic={expected_bucket_totals[i]}, got {stat.total_traffic}"
                )
                total_traffic += stat.total_traffic


            assert total_traffic == expected_total_traffic, (
                f"Expected total_traffic={expected_total_traffic}, got {total_traffic}"
            )

    @pytest.mark.asyncio
    @pytest.mark.parametrize("period", [Period.hour, Period.day])
    async def test_admin_usages_multiple_periods_strict(self, period):
        """
        Strict test: Multiple periods with admin-level aggregation.
        """
        async with TestSession() as session:
            admin_id, user_id, node_id = await setup_test_data(session)

            start_utc = datetime(2026, 11, 1, 0, 0, 0, tzinfo=UTC)
            end_utc = datetime(2026, 11, 15, 0, 0, 0, tzinfo=UTC)


            current = start_utc
            while current < end_utc:
                record = NodeUserUsage(
                    created_at=current,
                    user_id=user_id,
                    node_id=node_id,
                    used_traffic=5000000,
                )
                session.add(record)
                current += timedelta(hours=6)
            await session.commit()

            result = await get_admin_usages(
                session,
                admin_id=admin_id,
                start=start_utc,
                end=end_utc,
                period=period,
            )

            assert result.stats is not None
            assert -1 in result.stats
            stats = result.stats[-1]




            total_traffic = 0


            for stat in stats:
                assert stat.period_start >= start_utc
                assert stat.period_start < end_utc


                assert stat.total_traffic > 0, f"Traffic should be > 0, got {stat.total_traffic}"

                assert stat.total_traffic % 5000000 == 0, f"Traffic {stat.total_traffic} is not a multiple of 5000000"
                total_traffic += stat.total_traffic


            assert total_traffic > 0, "Should have non-zero total traffic"
            assert total_traffic % 5000000 == 0, "Total traffic must be multiple of 5000000"


class TestGetUserCountMetricStats:
    """Test user activity/status metric aggregation over node_user_usages."""

    @pytest.mark.asyncio
    async def test_timezone_filtering_distinct_counts_and_current_statuses(self):
        async with TestSession() as session:
            admin_id, active_user_id, node_id = await setup_test_data(session)
            admin_username = (await session.execute(select(Admin.username).where(Admin.id == admin_id))).scalar_one()

            expired_user = User(
                username=f"expired_count_{uuid4().hex[:8]}",
                admin_id=admin_id,
                status=UserStatus.expired,
                proxy_settings=ProxyTable().dict(no_obj=True),
            )
            limited_user = User(
                username=f"limited_count_{uuid4().hex[:8]}",
                admin_id=admin_id,
                status=UserStatus.limited,
                proxy_settings=ProxyTable().dict(no_obj=True),
            )
            session.add_all([expired_user, limited_user])
            await session.flush()

            tehran_tz = timezone(timedelta(hours=3, minutes=30))
            start = datetime(2026, 12, 10, 0, 0, 0, tzinfo=tehran_tz)
            end = datetime(2026, 12, 10, 3, 0, 0, tzinfo=tehran_tz)
            rows = [
                (active_user_id, datetime(2026, 12, 9, 23, 50, 0, tzinfo=tehran_tz)),
                (active_user_id, datetime(2026, 12, 10, 0, 10, 0, tzinfo=tehran_tz)),
                (active_user_id, datetime(2026, 12, 10, 0, 20, 0, tzinfo=tehran_tz)),
                (expired_user.id, datetime(2026, 12, 10, 0, 30, 0, tzinfo=tehran_tz)),
                (limited_user.id, datetime(2026, 12, 10, 1, 5, 0, tzinfo=tehran_tz)),
                (active_user_id, datetime(2026, 12, 10, 1, 10, 0, tzinfo=tehran_tz)),
                (active_user_id, datetime(2026, 12, 10, 3, 0, 0, tzinfo=tehran_tz)),
            ]
            for idx, (user_id, local_ts) in enumerate(rows):
                session.add(
                    NodeUserUsage(
                        created_at=local_ts.astimezone(UTC),
                        user_id=user_id,
                        node_id=node_id,
                        used_traffic=idx + 1,
                    )
                )
            await session.commit()

            online = await get_user_count_metric_stats(
                session,
                admins=[admin_username],
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.online,
            )
            expired = await get_user_count_metric_stats(
                session,
                admins=[admin_username],
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.expired,
            )
            limited = await get_user_count_metric_stats(
                session,
                admins=[admin_username],
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.limited,
            )

            assert isinstance(online, UserCountMetricStatsList)
            stats = online.stats[-1]
            assert [stat.period_start for stat in stats] == [
                datetime(2026, 12, 10, 0, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 12, 10, 1, 0, 0, tzinfo=tehran_tz),
            ]
            assert [stat.count for stat in online.stats[-1]] == [2, 2]
            assert [stat.count for stat in expired.stats[-1]] == [1, 0]
            assert [stat.count for stat in limited.stats[-1]] == [0, 1]

    @pytest.mark.asyncio
    async def test_single_metric_responses_share_count_logic(self):
        async with TestSession() as session:
            admin_id, active_user_id, node_id = await setup_test_data(session)

            expired_user = User(
                username=f"expired_metric_{uuid4().hex[:8]}",
                admin_id=admin_id,
                status=UserStatus.expired,
                proxy_settings=ProxyTable().dict(no_obj=True),
            )
            limited_user = User(
                username=f"limited_metric_{uuid4().hex[:8]}",
                admin_id=admin_id,
                status=UserStatus.limited,
                proxy_settings=ProxyTable().dict(no_obj=True),
            )
            session.add_all([expired_user, limited_user])
            await session.flush()

            start = datetime(2026, 12, 12, 0, 0, 0, tzinfo=UTC)
            end = datetime(2026, 12, 12, 1, 0, 0, tzinfo=UTC)
            rows = [
                (active_user_id, start + timedelta(minutes=5)),
                (active_user_id, start + timedelta(minutes=15)),
                (expired_user.id, start + timedelta(minutes=25)),
                (limited_user.id, start + timedelta(minutes=35)),
            ]
            for idx, (user_id, created_at) in enumerate(rows):
                session.add(
                    NodeUserUsage(
                        created_at=created_at,
                        user_id=user_id,
                        node_id=node_id,
                        used_traffic=idx + 1,
                    )
                )
            await session.commit()

            online = await get_user_count_metric_stats(
                session,
                admins=None,
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.online,
            )
            expired = await get_user_count_metric_stats(
                session,
                admins=None,
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.expired,
            )
            limited = await get_user_count_metric_stats(
                session,
                admins=None,
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.limited,
            )

            assert isinstance(online, UserCountMetricStatsList)
            assert online.metric == UserCountMetric.online
            assert online.stats[-1][0].count == 3
            assert expired.metric == UserCountMetric.expired
            assert expired.stats[-1][0].count == 1
            assert limited.metric == UserCountMetric.limited
            assert limited.stats[-1][0].count == 1

    @pytest.mark.asyncio
    async def test_partial_first_bucket_is_excluded(self):
        async with TestSession() as session:
            _admin_id, user_id, node_id = await setup_test_data(session)

            tehran_tz = timezone(timedelta(hours=3, minutes=30))
            start = datetime(2026, 5, 9, 14, 2, 37, tzinfo=tehran_tz)
            end = datetime(2026, 5, 9, 18, 0, 0, tzinfo=tehran_tz)
            local_timestamps = [
                datetime(2026, 5, 9, 14, 10, 0, tzinfo=tehran_tz),
                datetime(2026, 5, 9, 15, 10, 0, tzinfo=tehran_tz),
                datetime(2026, 5, 9, 16, 10, 0, tzinfo=tehran_tz),
            ]
            for idx, local_ts in enumerate(local_timestamps):
                session.add(
                    NodeUserUsage(
                        created_at=local_ts.astimezone(UTC),
                        user_id=user_id,
                        node_id=node_id,
                        used_traffic=idx + 1,
                    )
                )
            await session.commit()

            result = await get_user_count_metric_stats(
                session,
                admins=None,
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.online,
            )

            stats = result.stats[-1]
            assert [stat.period_start for stat in stats] == [
                datetime(2026, 5, 9, 15, 0, 0, tzinfo=tehran_tz),
                datetime(2026, 5, 9, 16, 0, 0, tzinfo=tehran_tz),
            ]
            assert [stat.count for stat in stats] == [1, 1]

    @pytest.mark.asyncio
    async def test_node_grouping_node_filter_and_admin_filter(self):
        async with TestSession() as session:
            admin_id, user_id, node_id = await setup_test_data(session)
            admin_username = (await session.execute(select(Admin.username).where(Admin.id == admin_id))).scalar_one()

            admin_two = Admin(username=f"admin_counts_{uuid4().hex[:8]}", hashed_password="secret", role_id=3)
            node_two = Node(
                name=f"node_counts_{uuid4().hex[:8]}",
                address="127.0.0.1",
                port=8081,
                api_port=62051,
                server_ca="ca",
                api_key="key",
                core_config_id=None,
            )
            session.add_all([admin_two, node_two])
            await session.flush()

            other_user = User(
                username=f"other_count_{uuid4().hex[:8]}",
                admin_id=admin_two.id,
                status=UserStatus.expired,
                proxy_settings=ProxyTable().dict(no_obj=True),
            )
            session.add(other_user)
            await session.flush()

            start = datetime(2026, 12, 11, 0, 0, 0, tzinfo=UTC)
            end = datetime(2026, 12, 11, 1, 0, 0, tzinfo=UTC)
            rows = [
                (user_id, node_id, start + timedelta(minutes=10)),
                (user_id, node_two.id, start + timedelta(minutes=20)),
                (other_user.id, node_id, start + timedelta(minutes=30)),
                (other_user.id, node_two.id, start + timedelta(minutes=40)),
            ]
            for idx, (row_user_id, row_node_id, created_at) in enumerate(rows):
                session.add(
                    NodeUserUsage(
                        created_at=created_at,
                        user_id=row_user_id,
                        node_id=row_node_id,
                        used_traffic=idx + 1,
                    )
                )
            await session.commit()

            grouped_online = await get_user_count_metric_stats(
                session,
                admins=None,
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.online,
                group_by_node=True,
            )
            assert grouped_online.stats[node_id][0].count == 2
            assert grouped_online.stats[node_two.id][0].count == 2

            admin_filtered_online = await get_user_count_metric_stats(
                session,
                admins=[admin_username],
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.online,
                group_by_node=True,
            )
            assert admin_filtered_online.stats[node_id][0].count == 1
            assert admin_filtered_online.stats[node_two.id][0].count == 1

            node_filtered_online = await get_user_count_metric_stats(
                session,
                admins=None,
                start=start,
                end=end,
                period=Period.hour,
                metric=UserCountMetric.online,
                node_id=node_id,
            )
            assert list(node_filtered_online.stats) == [node_id]
            assert node_filtered_online.stats[node_id][0].count == 2

    @pytest.mark.asyncio
    async def test_status_metrics_reject_node_scope(self):
        async with TestSession() as session:
            _admin_id, _user_id, node_id = await setup_test_data(session)

            start = datetime(2026, 12, 11, 0, 0, 0, tzinfo=UTC)
            end = datetime(2026, 12, 11, 1, 0, 0, tzinfo=UTC)

            with pytest.raises(ValueError, match="Only online user counts"):
                await get_user_count_metric_stats(
                    session,
                    admins=None,
                    start=start,
                    end=end,
                    period=Period.hour,
                    metric=UserCountMetric.expired,
                    node_id=node_id,
                )

            with pytest.raises(ValueError, match="Only online user counts"):
                await get_user_count_metric_stats(
                    session,
                    admins=None,
                    start=start,
                    end=end,
                    period=Period.hour,
                    metric=UserCountMetric.limited,
                    group_by_node=True,
                )


class TestGetNodesOutboundUsage:
    """Per-outbound usage grouped by tag, over all nodes or one."""

    @pytest.mark.asyncio
    async def test_groups_by_tag_and_filters_node_and_partial_bucket(self):
        async with TestSession() as session:
            _, _, node_a = await setup_test_data(session, "outbound_a")
            _, _, node_b = await setup_test_data(session, "outbound_b")

            rows = [
                (datetime(2032, 5, 1, 10, 0, tzinfo=UTC), node_a, "direct", 1, 10),
                (datetime(2032, 5, 1, 10, 10, tzinfo=UTC), node_b, "direct", 2, 20),
                (datetime(2032, 5, 1, 10, 20, tzinfo=UTC), node_a, "warp", 4, 40),
                (datetime(2032, 5, 1, 11, 0, tzinfo=UTC), node_a, "direct", 8, 80),
                (datetime(2032, 5, 1, 12, 0, tzinfo=UTC), node_a, "direct", 100, 100),
            ]
            for created_at, node_id, tag, up, down in rows:
                session.add(
                    NodeOutboundUsage(
                        created_at=created_at, node_id=node_id, outbound_tag=tag, uplink=up, downlink=down
                    )
                )
            await session.commit()

            start = datetime(2032, 5, 1, 10, 0, tzinfo=UTC)
            end = datetime(2032, 5, 1, 12, 0, tzinfo=UTC)
            result = await get_nodes_outbound_usage(session, start=start, end=end, period=Period.hour)

            assert isinstance(result, NodeOutboundUsageStatsList)
            summary = {
                tag: [(stat.period_start.astimezone(UTC).hour, stat.uplink, stat.downlink) for stat in stats]
                for tag, stats in result.stats.items()
            }
            assert summary == {"direct": [(10, 3, 30), (11, 8, 80)], "warp": [(10, 4, 40)]}

            only_b = await get_nodes_outbound_usage(session, start=start, end=end, period=Period.hour, node_id=node_b)
            assert {tag: [(s.uplink, s.downlink) for s in stats] for tag, stats in only_b.stats.items()} == {
                "direct": [(2, 20)]
            }


            tehran = timezone(timedelta(hours=3, minutes=30))
            shifted = await get_nodes_outbound_usage(
                session,
                start=datetime(2032, 5, 1, 13, 32, tzinfo=tehran),
                end=end,
                period=Period.hour,
            )

            assert {
                tag: [(stat.period_start, stat.uplink, stat.downlink) for stat in stats]
                for tag, stats in shifted.stats.items()
            } == {"direct": [(datetime(2032, 5, 1, 14, 0, tzinfo=tehran), 8, 80)]}

            for model in (NodeOutboundUsage,):
                for row in (await session.execute(select(model).where(model.node_id.in_([node_a, node_b])))).scalars():
                    await session.delete(row)
            for node_id in (node_a, node_b):
                await session.delete(await session.get(Node, node_id))
            await session.commit()
